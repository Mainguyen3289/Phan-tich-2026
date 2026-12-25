/**
 * CHI TIET XU HUONG 12 THANG (COMBO AREA/LINE)
 */
(function () {
  let chart = null;

  function render(branchCode) {
    const months = EnterpriseDataset.monthly.map(m => m.month);
    const rows = months.map(m => {
      const sub = EnterpriseDataset.branchMonthly.filter(r =>
        r.month === m && (branchCode === 'ALL' || r.cn === branchCode)
      );
      const completed = sub.reduce((s, r) => s + r.completed, 0);
      const cancelledRma = sub.reduce((s, r) => s + r.cancelledRma, 0);
      const qty = sub.reduce((s, r) => s + r.qty, 0);
      const revenue = sub.reduce((s, r) => s + r.revenue, 0);
      const cogs = sub.reduce((s, r) => s + r.cogs, 0);
      const grossProfit = sub.reduce((s, r) => s + r.grossProfit, 0);
      const opex = sub.reduce((s, r) => s + r.opex, 0);
      const netProfit = grossProfit - opex;
      const netMargin = revenue > 0 ? (netProfit / revenue) * 100 : 0;
      return { month: m, completed, cancelledRma, qty, revenue, cogs, grossProfit, opex, netProfit, netMargin };
    });

    const options = {
      series: [
        { name: 'Doanh Thu Thuần (Triệu)', type: 'area', data: rows.map(r => Math.round(r.revenue / 1e6)) },
        { name: 'Chi Phí OPEX (Triệu)', type: 'line', data: rows.map(r => Math.round(r.opex / 1e6)) },
        { name: 'Lợi Nhuận Ròng (Triệu)', type: 'line', data: rows.map(r => Math.round(r.netProfit / 1e6)) }
      ],
      chart: { height: 360, type: 'line', fontFamily: 'Plus Jakarta Sans, sans-serif', toolbar: { show: false } },
      colors: ['#4f46e5', '#f59e0b', '#10b981'],
      stroke: { width: [2.5, 2.5, 3], curve: 'smooth', dashArray: [0, 5, 0] },
      fill: { type: ['gradient', 'solid', 'solid'], gradient: { opacityFrom: 0.35, opacityTo: 0.05 } },
      markers: { size: [4, 3, 4] },
      xaxis: { categories: months },
      yaxis: { labels: { formatter: v => formatNumber(v) + ' tr' } },
      tooltip: { shared: true, y: { formatter: v => formatNumber(v) + ' triệu đ' } },
      legend: { position: 'top', horizontalAlign: 'right' }
    };

    if (chart) chart.updateOptions(options);
    else {
      chart = new ApexCharts(document.querySelector('#detail-trend-chart'), options);
      chart.render();
    }

    const tot = rows.reduce((a, r) => ({
      completed: a.completed + r.completed,
      cancelledRma: a.cancelledRma + r.cancelledRma,
      qty: a.qty + r.qty,
      revenue: a.revenue + r.revenue,
      cogs: a.cogs + r.cogs,
      grossProfit: a.grossProfit + r.grossProfit,
      opex: a.opex + r.opex,
      netProfit: a.netProfit + r.netProfit
    }), { completed: 0, cancelledRma: 0, qty: 0, revenue: 0, cogs: 0, grossProfit: 0, opex: 0, netProfit: 0 });
    const totMargin = tot.revenue > 0 ? (tot.netProfit / tot.revenue) * 100 : 0;

    const tbody = document.getElementById('trend-table-body');
    tbody.innerHTML = rows.map(r => `
      <tr>
        <td style="font-weight:700;">${r.month}</td>
        <td class="text-right">${formatNumber(r.completed)}</td>
        <td class="text-right">${formatNumber(r.cancelledRma)}</td>
        <td class="text-right">${formatNumber(r.qty)}</td>
        <td class="text-right" style="font-weight:700;">${formatVND(r.revenue)}</td>
        <td class="text-right">${formatVND(r.cogs)}</td>
        <td class="text-right">${formatVND(r.grossProfit)}</td>
        <td class="text-right">${formatVND(r.opex)}</td>
        <td class="text-right" style="font-weight:700;color:${r.netProfit >= 0 ? '#059669' : '#dc2626'};">${formatVND(r.netProfit)}</td>
        <td class="text-right" style="font-weight:700;">${r.netMargin.toFixed(1)}%</td>
      </tr>
    `).join('') + `
      <tr style="background:#f1f5f9;font-weight:800;">
        <td>TỔNG 2026</td>
        <td class="text-right">${formatNumber(tot.completed)}</td>
        <td class="text-right">${formatNumber(tot.cancelledRma)}</td>
        <td class="text-right">${formatNumber(tot.qty)}</td>
        <td class="text-right">${formatVND(tot.revenue)}</td>
        <td class="text-right">${formatVND(tot.cogs)}</td>
        <td class="text-right">${formatVND(tot.grossProfit)}</td>
        <td class="text-right">${formatVND(tot.opex)}</td>
        <td class="text-right" style="color:#059669;">${formatVND(tot.netProfit)}</td>
        <td class="text-right">${totMargin.toFixed(1)}%</td>
      </tr>
    `;
  }

  document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
    const sel = document.getElementById('trend-branch');
    EnterpriseDataset.branches.forEach(b => {
      const opt = document.createElement('option');
      opt.value = b.code;
      opt.textContent = `${b.code} - ${b.name}`;
      sel.appendChild(opt);
    });
    sel.addEventListener('change', e => render(e.target.value));
    render('ALL');
  });
})();

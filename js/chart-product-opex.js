/**
 * CHI TIET 40 SKU THIET BI & CO CAU OPEX
 */
(function () {
  function stockPill(st) {
    if (st === 'CAN_NHAP_GAP') return '<span class="pill-danger">CẦN NHẬP GẤP</span>';
    if (st === 'THEO_DOI') return '<span class="pill-warn">THEO DÕI</span>';
    return '<span class="pill-ok">AN TOÀN</span>';
  }

  function renderCharts() {
    const groupMap = {};
    EnterpriseDataset.products.forEach(p => {
      groupMap[p.group] = (groupMap[p.group] || 0) + p.revenue;
    });
    const labels = Object.keys(groupMap);
    const values = labels.map(k => Math.round(groupMap[k] / 1e6));

    new ApexCharts(document.querySelector('#detail-sku-chart'), {
      series: values,
      labels: labels,
      chart: { type: 'donut', height: 320, fontFamily: 'Plus Jakarta Sans, sans-serif', toolbar: { show: false } },
      colors: ['#4f46e5', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6'],
      legend: { position: 'bottom' },
      dataLabels: { enabled: true, formatter: v => v.toFixed(1) + '%' },
      tooltip: { y: { formatter: v => formatNumber(v) + ' triệu đ' } }
    }).render();

    const rows = EnterpriseDataset.branchMonthly;
    const opexCats = [
      rows.reduce((s, r) => s + r.opexSalary, 0),
      rows.reduce((s, r) => s + r.opexRent, 0),
      rows.reduce((s, r) => s + r.opexMarketing, 0),
      rows.reduce((s, r) => s + r.opexLogistics, 0),
      rows.reduce((s, r) => s + r.opexMaintenance, 0)
    ].map(v => Math.round(v / 1e6));

    new ApexCharts(document.querySelector('#detail-opex-chart'), {
      series: opexCats,
      labels: ['Lương & Thưởng NV', 'Thuê Kho & Mặt Bằng', 'Marketing Bán Hàng', 'Logistics Vận Chuyển', 'Bảo Trì & RMA Khác'],
      chart: { type: 'donut', height: 320, fontFamily: 'Plus Jakarta Sans, sans-serif', toolbar: { show: false } },
      colors: ['#4f46e5', '#6366f1', '#f59e0b', '#06b6d4', '#ec4899'],
      legend: { position: 'bottom' },
      dataLabels: { enabled: true, formatter: v => v.toFixed(1) + '%' },
      tooltip: { y: { formatter: v => formatNumber(v) + ' triệu đ' } }
    }).render();
  }

  function renderTable() {
    const grp = document.getElementById('filter-sku-group').value;
    const st = document.getElementById('filter-stock-status').value;

    const list = EnterpriseDataset.products.filter(p =>
      (grp === 'ALL' || p.group === grp) &&
      (st === 'ALL' || p.stockStatus === st)
    );

    document.getElementById('sku-count-badge').textContent = `${list.length} SKU`;
    document.getElementById('sku-table-body').innerHTML = list.map(p => `
      <tr>
        <td style="font-weight:700;color:#4f46e5;">${p.sku}</td>
        <td style="font-weight:600;">${p.partNumber}</td>
        <td>${p.group}</td>
        <td>${p.brand}</td>
        <td>${p.name}</td>
        <td class="text-right">${formatNumber(p.soldQty)} ${p.unit}</td>
        <td class="text-right" style="font-weight:700;">${formatVND(p.revenue)}</td>
        <td class="text-right" style="font-weight:800;">${formatNumber(p.closeStock)}</td>
        <td>${stockPill(p.stockStatus)}</td>
      </tr>
    `).join('');
  }

  document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
    const groups = [...new Set(EnterpriseDataset.products.map(p => p.group))];
    const sel = document.getElementById('filter-sku-group');
    groups.forEach(g => {
      const opt = document.createElement('option');
      opt.value = g;
      opt.textContent = g;
      sel.appendChild(opt);
    });
    sel.addEventListener('change', renderTable);
    document.getElementById('filter-stock-status').addEventListener('change', renderTable);
    renderCharts();
    renderTable();
  });
})();

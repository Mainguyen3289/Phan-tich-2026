/**
 * CHI TIET CHI NHANH & 48 CHUYEN VIEN KINH DOANH
 */
(function () {
  let bChart = null;
  let sChart = null;

  function ratingPill(rating) {
    if (rating === 'Xuat sac') return '<span class="pill-ok">Xuất sắc</span>';
    if (rating === 'Dat KPI') return '<span class="status-pill status-in-progress">Đạt KPI</span>';
    if (rating === 'Can co gang') return '<span class="pill-warn">Cần cố gắng</span>';
    return '<span class="pill-danger">Không đạt</span>';
  }

  function render() {
    const cn = document.getElementById('filter-cn').value;
    const rating = document.getElementById('filter-rating').value;

    const sortedBranches = [...EnterpriseDataset.branches].sort((a, b) => b.revenue - a.revenue);
    const bOpts = {
      series: [
        { name: 'Thực Hiện (Triệu)', data: sortedBranches.map(b => Math.round(b.revenue / 1e6)) },
        { name: 'Chỉ Tiêu (Triệu)', data: sortedBranches.map(b => Math.round(b.target / 1e6)) }
      ],
      chart: { type: 'bar', height: 340, fontFamily: 'Plus Jakarta Sans, sans-serif', toolbar: { show: false } },
      plotOptions: { bar: { horizontal: true, barHeight: '62%', borderRadius: 4 } },
      colors: ['#4f46e5', '#cbd5e1'],
      dataLabels: { enabled: false },
      xaxis: { categories: sortedBranches.map(b => `${b.code} (${b.kpiPct}%)`) },
      tooltip: { y: { formatter: v => formatNumber(v) + ' triệu đ' } },
      legend: { position: 'top' }
    };
    if (bChart) bChart.updateOptions(bOpts);
    else { bChart = new ApexCharts(document.querySelector('#detail-branch-chart'), bOpts); bChart.render(); }

    const filteredStaff = EnterpriseDataset.salesStaff
      .filter(s => (cn === 'ALL' || s.cn === cn) && (rating === 'ALL' || s.rating === rating))
      .sort((a, b) => b.revenue - a.revenue);

    const top10 = filteredStaff.slice(0, 10);
    const sOpts = {
      series: [{ name: 'Doanh Số 12T (Triệu)', data: top10.map(s => Math.round(s.revenue / 1e6)) }],
      chart: { type: 'bar', height: 340, fontFamily: 'Plus Jakarta Sans, sans-serif', toolbar: { show: false } },
      plotOptions: { bar: { horizontal: true, barHeight: '60%', borderRadius: 4 } },
      colors: ['#10b981'],
      dataLabels: { enabled: true, formatter: (v, o) => `${formatNumber(v)} tr (${top10[o.dataPointIndex].kpiPct}%)` },
      xaxis: { categories: top10.map(s => `${s.name} (${s.cn})`) },
      tooltip: { y: { formatter: v => formatNumber(v) + ' triệu đ' } }
    };
    if (sChart) sChart.updateOptions(sOpts);
    else { sChart = new ApexCharts(document.querySelector('#detail-staff-chart'), sOpts); sChart.render(); }

    document.getElementById('staff-count-badge').textContent = `${filteredStaff.length} nhân sự`;
    document.getElementById('staff-table-body').innerHTML = filteredStaff.map(s => `
      <tr>
        <td style="font-weight:700;color:#4f46e5;">${s.id}</td>
        <td style="font-weight:700;">${s.name}</td>
        <td>${s.cn} - ${s.branchName}</td>
        <td class="text-right">${formatVND(s.target)}</td>
        <td class="text-right" style="font-weight:700;">${formatVND(s.revenue)}</td>
        <td class="text-right" style="font-weight:700;">${s.kpiPct.toFixed(1)}%</td>
        <td>${ratingPill(s.rating)}</td>
      </tr>
    `).join('');
  }

  document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
    const sel = document.getElementById('filter-cn');
    EnterpriseDataset.branches.forEach(b => {
      const opt = document.createElement('option');
      opt.value = b.code;
      opt.textContent = `${b.code} - ${b.name}`;
      sel.appendChild(opt);
    });
    sel.addEventListener('change', render);
    document.getElementById('filter-rating').addEventListener('change', render);
    render();
  });
})();

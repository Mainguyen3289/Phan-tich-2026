/**
 * INDEX DASHBOARD CONTROLLER - QUAN LY THIET BI DIEN TU 12 THANG 2026
 */
(function () {
  const state = {
    month: 'ALL',
    branch: 'ALL',
    status: 'ALL',
    search: '',
    page: 1,
    pageSize: 10
  };

  let trendChart = null;
  let branchChart = null;
  let staffChart = null;
  let skuChart = null;
  let opexChart = null;

  const branchNameMap = {};
  EnterpriseDataset.branches.forEach(b => {
    branchNameMap[b.code] = b.name;
  });

  function initFilters() {
    const mSel = document.getElementById('global-month');
    EnterpriseDataset.monthly.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m.month;
      opt.textContent = m.month;
      mSel.appendChild(opt);
    });

    const bSel = document.getElementById('global-branch');
    EnterpriseDataset.branches.forEach(b => {
      const opt = document.createElement('option');
      opt.value = b.code;
      opt.textContent = `${b.code} - ${b.name}`;
      bSel.appendChild(opt);
    });

    mSel.addEventListener('change', e => {
      state.month = e.target.value;
      state.page = 1;
      renderAll();
    });

    bSel.addEventListener('change', e => {
      state.branch = e.target.value;
      state.page = 1;
      renderAll();
    });

    document.getElementById('btn-reset-filters').addEventListener('click', () => {
      state.month = 'ALL';
      state.branch = 'ALL';
      state.status = 'ALL';
      state.search = '';
      state.page = 1;
      mSel.value = 'ALL';
      bSel.value = 'ALL';
      document.getElementById('table-status').value = 'ALL';
      document.getElementById('table-search').value = '';
      renderAll();
    });

    document.getElementById('table-status').addEventListener('change', e => {
      state.status = e.target.value;
      state.page = 1;
      renderTable();
    });

    document.getElementById('table-search').addEventListener('input', e => {
      state.search = e.target.value.trim().toLowerCase();
      state.page = 1;
      renderTable();
    });

    document.getElementById('btn-export-excel').addEventListener('click', exportFilteredExcel);
  }

  function getFilteredBranchMonthly() {
    return EnterpriseDataset.branchMonthly.filter(r =>
      (state.month === 'ALL' || r.month === state.month) &&
      (state.branch === 'ALL' || r.cn === state.branch)
    );
  }

  function renderKPIs() {
    const rows = getFilteredBranchMonthly();
    const completed = rows.reduce((s, r) => s + r.completed, 0);
    const cancelled = rows.reduce((s, r) => s + r.cancelledRma, 0);
    const revenue = rows.reduce((s, r) => s + r.revenue, 0);
    const grossProfit = rows.reduce((s, r) => s + r.grossProfit, 0);
    const opex = rows.reduce((s, r) => s + r.opex, 0);
    const netProfit = grossProfit - opex;
    const netMargin = revenue > 0 ? (netProfit / revenue) * 100 : 0;

    let target = 0;
    if (state.branch === 'ALL') {
      target = EnterpriseDataset.kpis.revenueTarget;
    } else {
      const b = EnterpriseDataset.branches.find(x => x.code === state.branch);
      target = b ? b.target : 0;
    }
    if (state.month !== 'ALL') {
      target = target / 12;
    }
    const kpiPct = target > 0 ? (revenue / target) * 100 : 0;

    document.getElementById('kpi-orders').textContent = formatNumber(completed);
    document.getElementById('kpi-orders-sub').innerHTML =
      `Hủy/RMA: <strong class="warn">${formatNumber(cancelled)}</strong> · SL xuất: ${formatNumber(rows.reduce((s, r) => s + r.qty, 0))}`;

    document.getElementById('kpi-revenue').textContent = formatBillions(revenue);
    document.getElementById('kpi-revenue-sub').textContent =
      `${formatVND(revenue)} · LNG: ${formatBillions(grossProfit)}`;

    document.getElementById('kpi-netprofit').textContent = formatBillions(netProfit);
    document.getElementById('kpi-netprofit-sub').innerHTML =
      `Biên LN ròng: <strong class="${netMargin >= 0 ? 'up' : 'warn'}">${netMargin.toFixed(1)}%</strong> · OPEX: ${formatBillions(opex)}`;

    document.getElementById('kpi-progress').textContent = `${kpiPct.toFixed(1)}%`;
    document.getElementById('kpi-progress-sub').textContent = `Chỉ tiêu: ${formatVND(target)}`;
  }

  function renderTrendChart() {
    const months = EnterpriseDataset.monthly.map(m => m.month);
    const revSeries = [];
    const opexSeries = [];
    const netSeries = [];

    months.forEach(m => {
      const sub = EnterpriseDataset.branchMonthly.filter(r =>
        r.month === m && (state.branch === 'ALL' || r.cn === state.branch)
      );
      const rev = sub.reduce((s, r) => s + r.revenue, 0);
      const opx = sub.reduce((s, r) => s + r.opex, 0);
      const net = sub.reduce((s, r) => s + r.netProfit, 0);
      revSeries.push(Math.round(rev / 1e6));
      opexSeries.push(Math.round(opx / 1e6));
      netSeries.push(Math.round(net / 1e6));
    });

    const options = {
      series: [
        { name: 'Doanh Thu Thuần (Triệu)', type: 'area', data: revSeries },
        { name: 'Chi Phí OPEX (Triệu)', type: 'line', data: opexSeries },
        { name: 'Lợi Nhuận Ròng (Triệu)', type: 'line', data: netSeries }
      ],
      chart: {
        height: 330,
        type: 'line',
        fontFamily: 'Plus Jakarta Sans, sans-serif',
        toolbar: { show: false }
      },
      colors: ['#4f46e5', '#f59e0b', '#10b981'],
      stroke: { width: [2.5, 2.5, 3], curve: 'smooth', dashArray: [0, 5, 0] },
      fill: {
        type: ['gradient', 'solid', 'solid'],
        gradient: { shadeIntensity: 1, opacityFrom: 0.35, opacityTo: 0.05 }
      },
      markers: { size: [3, 3, 4] },
      xaxis: { categories: months },
      yaxis: {
        labels: { formatter: v => formatNumber(v) + ' tr' }
      },
      tooltip: {
        shared: true,
        y: { formatter: v => formatNumber(v) + ' triệu đ' }
      },
      legend: { position: 'top', horizontalAlign: 'right' }
    };

    if (trendChart) {
      trendChart.updateOptions(options);
    } else {
      trendChart = new ApexCharts(document.querySelector('#chart-trend-12t'), options);
      trendChart.render();
    }
  }

  function renderBranchAndStaff() {
    const sortedBranches = [...EnterpriseDataset.branches].sort((a, b) => b.revenue - a.revenue);
    const bOptions = {
      series: [
        { name: 'Thực Hiện (Triệu)', data: sortedBranches.map(b => Math.round(b.revenue / 1e6)) },
        { name: 'Chỉ Tiêu (Triệu)', data: sortedBranches.map(b => Math.round(b.target / 1e6)) }
      ],
      chart: {
        type: 'bar',
        height: 320,
        fontFamily: 'Plus Jakarta Sans, sans-serif',
        toolbar: { show: false }
      },
      plotOptions: { bar: { horizontal: true, barHeight: '62%', borderRadius: 4 } },
      colors: ['#4f46e5', '#cbd5e1'],
      dataLabels: { enabled: false },
      xaxis: {
        categories: sortedBranches.map(b => `${b.code} (${b.kpiPct}%)`),
        labels: { formatter: v => formatNumber(v) }
      },
      tooltip: { y: { formatter: v => formatNumber(v) + ' triệu đ' } },
      legend: { position: 'top' }
    };

    if (branchChart) branchChart.updateOptions(bOptions);
    else {
      branchChart = new ApexCharts(document.querySelector('#chart-branches-rank'), bOptions);
      branchChart.render();
    }

    const staffFiltered = EnterpriseDataset.salesStaff
      .filter(s => state.branch === 'ALL' || s.cn === state.branch)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);

    const sOptions = {
      series: [{ name: 'Doanh Số 12T (Triệu)', data: staffFiltered.map(s => Math.round(s.revenue / 1e6)) }],
      chart: {
        type: 'bar',
        height: 320,
        fontFamily: 'Plus Jakarta Sans, sans-serif',
        toolbar: { show: false }
      },
      plotOptions: { bar: { horizontal: true, barHeight: '58%', borderRadius: 5 } },
      colors: ['#10b981'],
      dataLabels: {
        enabled: true,
        formatter: (v, opt) => `${formatNumber(v)} tr (${staffFiltered[opt.dataPointIndex].kpiPct}%)`,
        style: { fontSize: '11px', colors: ['#0f172a'] }
      },
      xaxis: {
        categories: staffFiltered.map(s => `${s.name} (${s.cn})`)
      },
      tooltip: { y: { formatter: v => formatNumber(v) + ' triệu đ' } }
    };

    if (staffChart) staffChart.updateOptions(sOptions);
    else {
      staffChart = new ApexCharts(document.querySelector('#chart-top-staff'), sOptions);
      staffChart.render();
    }
  }

  function renderSkuAndOpex() {
    const groupMap = {};
    EnterpriseDataset.products.forEach(p => {
      groupMap[p.group] = (groupMap[p.group] || 0) + p.revenue;
    });
    const skuLabels = Object.keys(groupMap);
    const skuVals = skuLabels.map(k => Math.round(groupMap[k] / 1e6));

    const skuOpts = {
      series: skuVals,
      labels: skuLabels,
      chart: { type: 'donut', height: 240, fontFamily: 'Plus Jakarta Sans, sans-serif', toolbar: { show: false } },
      colors: ['#4f46e5', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6'],
      legend: { position: 'right', fontSize: '12px' },
      dataLabels: { enabled: true, formatter: v => v.toFixed(1) + '%' },
      tooltip: { y: { formatter: v => formatNumber(v) + ' triệu đ' } }
    };

    if (skuChart) skuChart.updateOptions(skuOpts);
    else {
      skuChart = new ApexCharts(document.querySelector('#chart-sku-groups'), skuOpts);
      skuChart.render();
    }

    const alerts = EnterpriseDataset.products
      .filter(p => p.stockStatus !== 'AN_TOAN')
      .sort((a, b) => a.closeStock - b.closeStock);

    document.getElementById('inventory-alerts').innerHTML = alerts.map(a => {
      const badge = a.stockStatus === 'CAN_NHAP_GAP'
        ? `<span class="pill-danger">CẦN NHẬP GẤP · Tồn: ${a.closeStock}</span>`
        : `<span class="pill-warn">THEO DÕI · Tồn: ${a.closeStock}</span>`;
      return `
        <div class="alert-row">
          <div>
            <div class="alert-sku">${a.sku} — ${a.partNumber}</div>
            <div class="alert-sub">${a.name}</div>
          </div>
          ${badge}
        </div>
      `;
    }).join('');

    const rows = getFilteredBranchMonthly();
    const opexCats = [
      rows.reduce((s, r) => s + r.opexSalary, 0),
      rows.reduce((s, r) => s + r.opexRent, 0),
      rows.reduce((s, r) => s + r.opexMarketing, 0),
      rows.reduce((s, r) => s + r.opexLogistics, 0),
      rows.reduce((s, r) => s + r.opexMaintenance, 0)
    ].map(v => Math.round(v / 1e6));

    const opexOpts = {
      series: opexCats,
      labels: ['Lương & Thưởng NV', 'Thuê Kho & Mặt Bằng', 'Marketing Bán Hàng', 'Logistics Vận Chuyển', 'Bảo Trì & RMA Khác'],
      chart: { type: 'donut', height: 340, fontFamily: 'Plus Jakarta Sans, sans-serif', toolbar: { show: false } },
      colors: ['#4f46e5', '#6366f1', '#f59e0b', '#06b6d4', '#ec4899'],
      legend: { position: 'bottom', fontSize: '12px' },
      dataLabels: { enabled: true, formatter: v => v.toFixed(1) + '%' },
      tooltip: { y: { formatter: v => formatNumber(v) + ' triệu đ' } }
    };

    if (opexChart) opexChart.updateOptions(opexOpts);
    else {
      opexChart = new ApexCharts(document.querySelector('#chart-opex-donut'), opexOpts);
      opexChart.render();
    }
  }

  function getFilteredTransactions() {
    return EnterpriseDataset.transactions.filter(tx => {
      if (state.month !== 'ALL' && tx.month !== state.month) return false;
      if (state.branch !== 'ALL' && tx.cn !== state.branch) return false;
      if (state.status !== 'ALL' && tx.status !== state.status) return false;
      if (state.search) {
        const hay = `${tx.id} ${tx.sku} ${tx.nv} ${tx.channel} ${tx.cn}`.toLowerCase();
        if (!hay.includes(state.search)) return false;
      }
      return true;
    });
  }

  function statusBadge(st) {
    if (st === 'Hoan_thanh') return '<span class="pill-ok">Hoàn thành</span>';
    if (st === 'Da_huy') return '<span class="pill-danger">Đã hủy</span>';
    if (st === 'Bao_hanh_RMA') return '<span class="pill-warn">Bảo hành RMA</span>';
    return '<span class="status-pill status-in-progress">Đang giao</span>';
  }

  function renderTable() {
    const filtered = getFilteredTransactions();
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;

    const start = (state.page - 1) * state.pageSize;
    const pageRows = filtered.slice(start, start + state.pageSize);

    document.getElementById('table-count-info').textContent = `Tìm thấy: ${formatNumber(total)} giao dịch`;

    const tbody = document.getElementById('tx-table-body');
    if (pageRows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;padding:24px;color:#94a3b8;">Không có giao dịch phù hợp</td></tr>';
    } else {
      tbody.innerHTML = pageRows.map(tx => `
        <tr>
          <td style="font-weight:700;color:#4f46e5;">${tx.id}</td>
          <td>${tx.date}</td>
          <td>${tx.month}</td>
          <td>${tx.cn}</td>
          <td>${tx.nv}</td>
          <td style="font-weight:600;">${tx.sku}</td>
          <td>${tx.channel}</td>
          <td class="text-right">${formatNumber(tx.qty)}</td>
          <td class="text-right" style="font-weight:700;">${formatVND(tx.rev)}</td>
          <td>${statusBadge(tx.status)}</td>
        </tr>
      `).join('');
    }

    const endIdx = Math.min(start + state.pageSize, total);
    document.getElementById('tx-page-info').textContent = total > 0
      ? `Hiển thị ${formatNumber(start + 1)}–${formatNumber(endIdx)} / ${formatNumber(total)} giao dịch`
      : '0 giao dịch';

    const ctrl = document.getElementById('tx-page-controls');
    ctrl.innerHTML = `
      <button class="pagination-btn" id="tx-prev" ${state.page <= 1 ? 'disabled' : ''}>Trước</button>
      <span style="font-size:0.8rem;font-weight:700;padding:0 8px;">Trang ${state.page} / ${totalPages}</span>
      <button class="pagination-btn" id="tx-next" ${state.page >= totalPages ? 'disabled' : ''}>Sau</button>
    `;
    document.getElementById('tx-prev').onclick = () => { if (state.page > 1) { state.page--; renderTable(); } };
    document.getElementById('tx-next').onclick = () => { if (state.page < totalPages) { state.page++; renderTable(); } };
  }

  function exportFilteredExcel() {
    const filtered = getFilteredTransactions();
    const sheetRows = filtered.map(tx => ({
      'Mã Giao Dịch': tx.id,
      'Ngày': tx.date,
      'Tháng': tx.month,
      'Mã CN': tx.cn,
      'Chi Nhánh': branchNameMap[tx.cn] || tx.cn,
      'Mã NV': tx.nv,
      'Mã SKU': tx.sku,
      'Kênh Bán': tx.channel,
      'Số Lượng': tx.qty,
      'Đơn Giá Bán': tx.price,
      'Thành Tiền (VNĐ)': tx.rev,
      'Giá Vốn (VNĐ)': tx.cogs,
      'Lợi Nhuận Gộp (VNĐ)': tx.profit,
      'Trạng Thái': tx.status
    }));
    const ws = XLSX.utils.json_to_sheet(sheetRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Nhat_Ky_Giao_Dich');
    XLSX.writeFile(wb, `Giao_Dich_2026_${state.month}_${state.branch}.xlsx`);
  }

  function renderAll() {
    renderKPIs();
    renderTrendChart();
    renderBranchAndStaff();
    renderSkuAndOpex();
    renderTable();
  }

  document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
    initFilters();
    renderAll();
  });
})();

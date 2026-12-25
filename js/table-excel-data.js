/**
 * KHO GIAO DICH 1.920 DONG & XUAT EXCEL (SHEETJS)
 */
(function () {
  let page = 1;
  const pageSize = 15;

  const branchNameMap = {};
  EnterpriseDataset.branches.forEach(b => { branchNameMap[b.code] = b.name; });

  function getFiltered() {
    const m = document.getElementById('f-month').value;
    const b = document.getElementById('f-branch').value;
    const st = document.getElementById('f-status').value;
    const ch = document.getElementById('f-channel').value;
    const q = document.getElementById('f-search').value.trim().toLowerCase();

    return EnterpriseDataset.transactions.filter(tx => {
      if (m !== 'ALL' && tx.month !== m) return false;
      if (b !== 'ALL' && tx.cn !== b) return false;
      if (st !== 'ALL' && tx.status !== st) return false;
      if (ch !== 'ALL' && tx.channel !== ch) return false;
      if (q) {
        const hay = `${tx.id} ${tx.sku} ${tx.nv} ${tx.channel} ${tx.cn}`.toLowerCase();
        if (!hay.includes(q)) return false;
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

  function render() {
    const filtered = getFiltered();
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    if (page > totalPages) page = totalPages;

    const start = (page - 1) * pageSize;
    const rows = filtered.slice(start, start + pageSize);

    document.getElementById('f-count').textContent = `${formatNumber(total)} giao dịch`;
    const tbody = document.getElementById('full-table-body');
    if (rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;padding:28px;color:#94a3b8;">Không tìm thấy giao dịch phù hợp</td></tr>';
    } else {
      tbody.innerHTML = rows.map(tx => `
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
          <td class="text-right" style="color:#059669;font-weight:600;">${formatVND(tx.profit)}</td>
          <td>${statusBadge(tx.status)}</td>
        </tr>
      `).join('');
    }

    const endIdx = Math.min(start + pageSize, total);
    document.getElementById('full-page-info').textContent = total > 0
      ? `Hiển thị ${formatNumber(start + 1)}–${formatNumber(endIdx)} / ${formatNumber(total)} bản ghi`
      : '0 bản ghi';

    const ctrl = document.getElementById('full-page-controls');
    ctrl.innerHTML = `
      <button class="pagination-btn" id="p-prev" ${page <= 1 ? 'disabled' : ''}>Trước</button>
      <span style="font-size:0.8rem;font-weight:700;padding:0 8px;">Trang ${page} / ${totalPages}</span>
      <button class="pagination-btn" id="p-next" ${page >= totalPages ? 'disabled' : ''}>Sau</button>
    `;
    document.getElementById('p-prev').onclick = () => { if (page > 1) { page--; render(); } };
    document.getElementById('p-next').onclick = () => { if (page < totalPages) { page++; render(); } };
  }

  function exportExcel() {
    const filtered = getFiltered();
    const data = filtered.map(tx => ({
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
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Giao_Dich_2026');
    XLSX.writeFile(wb, `Nhat_Ky_Giao_Dich_2026_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
    const fm = document.getElementById('f-month');
    EnterpriseDataset.monthly.forEach(m => {
      const o = document.createElement('option');
      o.value = m.month; o.textContent = m.month; fm.appendChild(o);
    });
    const fb = document.getElementById('f-branch');
    EnterpriseDataset.branches.forEach(b => {
      const o = document.createElement('option');
      o.value = b.code; o.textContent = `${b.code} - ${b.name}`; fb.appendChild(o);
    });
    ['f-month', 'f-branch', 'f-status', 'f-channel'].forEach(id => {
      document.getElementById(id).addEventListener('change', () => { page = 1; render(); });
    });
    document.getElementById('f-search').addEventListener('input', () => { page = 1; render(); });
    document.getElementById('btn-export-full').addEventListener('click', exportExcel);
    render();
  });
})();

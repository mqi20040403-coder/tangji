/* Local-only export for 糖记. No web fonts, remote services or third-party scripts. */
(() => {
  'use strict';
  const DAY = 86400000;
  const dash = '—';
  const round = n => Math.sign(n) * Math.round(Math.abs(n) * 10 + 1e-8) / 10;
  const show = v => v == null ? dash : v.toFixed(2).replace(/0$/, '');
  const span = a => a ? a.map(show).join('–') : dash;
  const signed = n => n == null ? dash : (n > 0 ? '+' : '') + show(n);
  const notes = [['food', '饮食'], ['med', '用药'], ['sport', '运动'], ['symptom', '身体情况']];
  const number = s => Date.parse(s + 'T00:00:00Z') / DAY;
  const mean = list => list.length ? round(list.reduce((a, b) => a + b, 0) / list.length) : null;
  const fraction = s => s.eligible ? s.inside + ' / ' + s.eligible : dash;
  const percent = s => s.eligible ? show(round(100 * s.inside / s.eligible)) + '%' : dash;
  const ratio = s => s.eligible ? s.inside / s.eligible : null;
  const state = ['未设目标', '目标内', '高于目标', '低于目标'];
  const rule = '目标内占比按当前个人目标计算，包含上下限。未设目标的记录不计入分母。';
  const pairing = '餐后差值 = 餐后值 − 同日同餐餐前值。仅统计测量时间晚于餐前的配对。';

  function stats(rows) {
    let min = Infinity, max = -Infinity, inside = 0, high = 0, low = 0;
    const values = [], deltas = [];
    for (const r of rows) {
      min = Math.min(min, r.value);
      max = Math.max(max, r.value);
      values.push(r.value);
      if (r.status === 1) inside++;
      if (r.status === 2) high++;
      if (r.status === 3) low++;
      if (r.delta != null) deltas.push(r.delta);
    }
    return {count: rows.length, mean: mean(values), range: rows.length ? [min, max] : null,
      inside, low, high, eligible: inside + low + high, pairs: deltas.length, delta: mean(deltas)};
  }

  function prepare({start, end, records, slots, targets = {}, demo = false}) {
    const names = new Map(slots.map(s => [s.id, s.label]));
    const days = new Map(), groups = new Map(), rows = [];
    const add = (map, key, value) => {
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(value);
    };
    for (const record of records) {
      const {slot, date} = record;
      if (date < start || date > end) continue;
      const value = Number(record.value), goal = targets[slot] || null;
      const status = !goal ? 0 : value < goal[0] ? 3 : value > goal[1] ? 2 : 1;
      const r = {...record, value, label: names.get(slot) || slot, goal, status, delta: null};
      rows.push(r);
      add(days, date, r);
      add(groups, slot, r);
    }
    if (!rows.length) throw new Error('所选日期内没有血糖记录。');
    for (const r of rows) {
      if (!/^[bld][12]$/.test(r.slot)) continue;
      const before = days.get(r.date).find(x => x.slot === r.slot[0] + '0');
      if (before && before.time < r.time) r.delta = r.value - before.value;
    }
    const bySlot = slots.filter(s => groups.has(s.id) || targets[s.id])
      .map(s => ({...s, goal: targets[s.id], ...stats(groups.get(s.id) || [])}));
    const daily = Array.from(days, ([date, data]) => ({date, ...stats(data)}));
    const period = start + ' 至 ' + end;
    const dayCount = number(end) - number(start) + 1;
    return {rows, bySlot, daily, summary: stats(rows), period, demo, start, end, dayCount};
  }

  // SpreadsheetML: uncompressed ZIP entries, with all user input encoded as literal strings.
  const encode = text => new TextEncoder().encode(text);
  const crcTable = Uint32Array.from({length: 256}, (_, i) => {
    for (let j = 0; j < 8; j++) i = (i >>> 1) ^ (i & 1 ? 0xedb88320 : 0);
    return i;
  });
  function zip(files) {
    const entries = [], directory = [];
    let offset = 0, dirSize = 0;
    for (const [name, text] of Object.entries(files)) {
      const path = encode(name), data = encode(text);
      let crc = -1;
      for (const b of data) crc = crcTable[(crc ^ b) & 255] ^ (crc >>> 8);
      const h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x04034b50, true);
      h.setUint16(4, 20, true);
      h.setUint16(12, 0x21, true);
      h.setUint32(14, ~crc, true);
      h.setUint32(18, data.length, true);
      h.setUint32(22, data.length, true);
      h.setUint16(26, path.length, true);
      c.setUint32(0, 0x02014b50, true);
      c.setUint16(4, 20, true);
      new Uint8Array(c.buffer).set(new Uint8Array(h.buffer, 4), 6);
      c.setUint32(42, offset, true);
      entries.push(h, path, data);
      directory.push(c, path);
      offset += 30 + path.length + data.length;
      dirSize += 46 + path.length;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, directory.length / 2, true);
    end.setUint16(10, directory.length / 2, true);
    end.setUint32(12, dirSize, true);
    end.setUint32(16, offset, true);
    return new Blob([...entries, ...directory, end], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
  }

  const xml = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/_x([\da-f]{4})_/gi, '_x005F_x$1_').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const mainNs = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const relNs = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const pkgNs = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const col = n => String.fromCharCode(65 + n);
  const styles = () => {
    const fonts = [['233146', 11], ['FFFFFF', 15], ['FFFFFF', 11], ['B43C50', 11], ['2364AD', 11], ['08795E', 11]];
    const fills = ['143046', '43566A', 'EFF4F8', 'FFF0F1'];
    const xfs = [
      [0, 0], [1, 2], [2, 3], [0, 4], [0, 0, 2], [0, 4, 2], [0, 0, 164], [0, 4, 164],
      [3, 5], [4, 4], [5, 4], [0, 0, 165], [0, 4, 165]
    ];
    return `<styleSheet xmlns="${mainNs}">
      <numFmts count="2"><numFmt numFmtId="164" formatCode="0.0%"/><numFmt numFmtId="165" formatCode="0.0#"/></numFmts>
      <fonts count="${fonts.length}">${fonts.map(([color, size], i) => `<font>${i ? '<b/>' : ''}<sz val="${size}"/><color rgb="FF${color}"/><name val="Microsoft YaHei"/></font>`).join('')}</fonts>
      <fills count="${fills.length + 2}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
      ${fills.map(v => `<fill><patternFill patternType="solid"><fgColor rgb="FF${v}"/><bgColor indexed="64"/></patternFill></fill>`).join('')}</fills>
      <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
      <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
      <cellXfs count="${xfs.length}">${xfs.map(([font, fill, num = 0], i) => `<xf fontId="${font}" fillId="${fill}" borderId="0" xfId="0" numFmtId="${num}" applyFont="1" applyFill="1" applyAlignment="1" applyNumberFormat="1"><alignment vertical="center" horizontal="${i === 1 ? 'left' : 'center'}" wrapText="1"/></xf>`).join('')}</cellXfs>
      <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
    </styleSheet>`;
  };

  function spreadsheet(m) {
    const sheets = [], s = m.summary;
    function sheet(name, widths, table, filter = false) {
      const merge = [], last = col(widths.length - 1);
      table.unshift({banner: true, text: '  糖记   ·   ' + name + (m.demo ? '   【示例数据】' : '') + '    ' + m.period + '    mmol/L'});
      const rows = table.map((row, i) => {
        const n = i + 1;
        const data = row.text ? [row.text] : row.data;
        if (row.text) merge.push(`<mergeCell ref="A${n}:${last}${n}"/>`);
        const cells = data.map((v, j) => {
          const style = row.banner ? 1 : row.head ? 2 : row.text ? 3 : row.status && j === 5 ?
            [0, 10, 8, 9][row.status] : row.percent === j ? 6 + i % 2 :
            row.decimal?.includes(j) ? 11 + i % 2 : (i % 2 ? 3 : 0);
          const attrs = `r="${col(j)}${n}" s="${style}"`;
          if (v == null || v === '') return `<c ${attrs}/>`;
          if (typeof v === 'number') return `<c ${attrs}><v>${v}</v></c>`;
          return `<c ${attrs} t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
        }).join('');
        return `<row r="${n}" ht="${row.banner ? 38 : row.height || 27}" customHeight="1">${cells}</row>`;
      }).join('');
      const cols = widths.map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join('');
      const doc = `<worksheet xmlns="${mainNs}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
        <sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="${filter ? 2 : 1}" topLeftCell="A${filter ? 3 : 2}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
        <cols>${cols}</cols><sheetData>${rows}</sheetData>
        ${filter ? `<autoFilter ref="A2:${last}${table.length}"/>` : ''}
        <mergeCells count="${merge.length}">${merge.join('')}</mergeCells>
        <pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
      sheets.push({name, doc});
    }
    const head = (...data) => ({head: true, data});
    sheet('血糖概览', [21, 13, 14, 14, 15, 17, 18, 16, 16], [
      head('有记录天数', '测量次数', '平均值', '最低值', '最高值', '目标内占比', '目标内 / 可评估', '高于目标', '低于目标'),
      {data: [m.daily.length + ' / ' + m.dayCount, s.count, s.mean, ...s.range, ratio(s), fraction(s), s.high, s.low], decimal: [2, 3, 4], percent: 5},
      {text: rule + '  未设目标 ' + (s.count - s.eligible) + ' 次。'},
      head('测量时段', '测量次数', '平均值', '最低值', '最高值', '个人目标', '目标内 / 可评估', '平均餐后差值', '配对次数'),
      ...m.bySlot.map(x => ({data: [x.label, x.count, x.mean, x.range?.[0], x.range?.[1], span(x.goal),
        fraction(x), x.delta, x.pairs || null], decimal: [2, 3, 4, 7]})),
      {text: pairing}, {text: '每条记录按相同权重计算平均值。完整饮食、用药、运动及身体情况见「测量明细」。'}
    ]);
    sheet('每日汇总', [18, 14, 14, 14, 14, 15, 16, 17, 17, 17, 16], [
      head('日期', '测量次数', '平均值', '最低值', '最高值', '目标内占比', '目标内', '可评估', '高于目标', '低于目标', '未设目标'),
      ...m.daily.map(d => ({data: [d.date, d.count, d.mean, ...d.range, ratio(d), d.inside, d.eligible,
        d.high, d.low, d.count - d.eligible], decimal: [2, 3, 4], percent: 5}))
    ], true);
    sheet('测量明细', [17, 12, 21, 13, 16, 17, 16, 28, 28, 28, 28], [
      head('日期', '时间', '测量时段', '血糖值', '个人目标', '目标状态', '餐后差值', ...notes.map(n => n[1])),
      ...m.rows.map(r => {
        const fields = notes.map(([k]) => r[k] || '');
        const lines = Math.max(1, ...fields.map(v => v.split(/\r?\n/).reduce((a, l) => a + Math.ceil(Math.max(1, l.length) / 11), 0)));
        return {data: [r.date, r.time, r.label, r.value, span(r.goal), state[r.status],
          r.delta == null ? null : round(r.delta), ...fields], status: r.status, decimal: [3, 6], height: Math.min(405, 10 + 18 * lines)};
      })
    ], true);
    const rel = (id, type, path) => `<Relationship Id="rId${id}" Type="${relNs}/${type}" Target="${path}"/>`;
    const over = (path, type) => `<Override PartName="/xl/${path}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${type}+xml"/>`;
    const files = {
      '[Content_Types].xml': `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${over('workbook', 'sheet.main')}${over('styles', 'styles')}${sheets.map((_, i) => over('worksheets/sheet' + (i+1), 'worksheet')).join('')}</Types>`,
      '_rels/.rels': `<Relationships xmlns="${pkgNs}">${rel(1, 'officeDocument', 'xl/workbook.xml')}</Relationships>`,
      'xl/workbook.xml': `<workbook xmlns="${mainNs}" xmlns:r="${relNs}"><sheets>${sheets.map((x, i) => `<sheet name="${x.name}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`,
      'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${pkgNs}">${sheets.map((_, i) => rel(i+1, 'worksheet', 'worksheets/sheet' + (i+1) + '.xml')).join('')}${rel(sheets.length+1, 'styles', 'styles.xml')}</Relationships>`,
      'xl/styles.xml': styles()
    };
    sheets.forEach((x, i) => files['xl/worksheets/sheet' + (i+1) + '.xml'] = x.doc);
    return zip(files);
  }

  // The same layout drives A4 pages and the long image. Coordinates are in a 1080 px grid.
  const WIDTH = 1080, A4 = 1528, LIMIT = 12000;
  const left = 52, right = WIDTH - left, width = right - left;
  const ink = '#182C40', muted = '#54697D', coral = '#EB5364', light = '#EFF4F7';
  const colors = [muted, '#09755D', '#BB3446', '#245FAA'];
  const setFont = (ctx, size, weight) => {
    ctx.font = `${weight} ${size}px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif`;
  };
  function drawing(ctx) {
    const text = (str, x, y, size = 23, color = ink, weight = 400, align = 'left', maxWidth = WIDTH) => {
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      setFont(ctx, size, weight);
      ctx.fillStyle = color;
      ctx.fillText(String(str), x, y, maxWidth);
    };
    const line = (x, y, x2, y2, color = '#DCE4EB', weight = 1.5) => {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2);
      ctx.strokeStyle = color; ctx.lineWidth = weight; ctx.stroke();
    };
    const box = (x, y, w, h, color, r = 0) => {
      ctx.fillStyle = color;
      if (r && ctx.roundRect) {
        ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
      } else ctx.fillRect(x, y, w, h);
    };
    return {ctx, text, line, box};
  }

  function header(d, m) {
    const {ctx, text, box} = d;
    ctx.fillStyle = coral;
    ctx.beginPath(); ctx.moveTo(73, 28);
    ctx.bezierCurveTo(65, 39, 53, 49, 53, 62);
    ctx.bezierCurveTo(53, 88, 93, 88, 93, 62);
    ctx.bezierCurveTo(93, 49, 81, 39, 73, 28);
    ctx.fill();
    text('糖记', 110, 59, 36, ink, 700);
    text('血糖记录报告', 210, 59, 36, ink, 600);
    if (m.demo) {
      box(454, 39, 130, 42, '#FDE9EC', 10);
      text('示例数据', 519, 60, 25, colors[2], 700, 'center');
    }
    text('单位  mmol/L', right, 59, 24, muted, 500, 'right');
    text(m.period, left, 112, 26, muted, 500);
    text('有记录 ' + m.daily.length + ' 天  /  共 ' + m.dayCount + ' 天', right, 112, 24, muted, 400, 'right');
  }

  function trend(d, m) {
    const {ctx, text, line} = d;
    text('每日平均血糖', left, 366, 29, ink, 700);
    text('按当天全部测量取平均，缺测日留空', right, 367, 21, muted, 400, 'right');
    const x0 = left + 70, x1 = right - 36, y0 = 425, y1 = 541;
    let min = Infinity, max = -Infinity;
    for (const v of m.daily) { min = Math.min(min, v.mean); max = Math.max(max, v.mean); }
    const low = Math.max(0, Math.floor(min) - 1), high = Math.max(low + 2, Math.ceil(max) + 1);
    const x = i => m.dayCount === 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * i / (m.dayCount - 1);
    const y = v => y1 - (v - low) * (y1 - y0) / (high - low);
    for (const v of [low, (low + high) / 2, high]) {
      text(v, x0 - 16, y(v), 21, muted, 400, 'right', 63);
      line(x0, y(v), x1, y(v));
    }
    const day0 = number(m.start), ticks = Math.min(m.dayCount, m.dayCount > 365 ? 5 : 7);
    for (let i = 0; i < ticks; i++) {
      const index = Math.round(i * (m.dayCount - 1) / Math.max(1, ticks - 1));
      const date = new Date((day0 + index) * DAY).toISOString().slice(0, 10);
      text(m.dayCount > 365 ? date : date.slice(5).replace('-', '/'), x(index), 577, 21, muted, 400, 'center');
    }
    let prev, prevX, prevY;
    for (const row of m.daily) {
      const day = number(row.date), cx = x(day - day0), cy = y(row.mean);
      if (day === prev + 1) line(prevX, prevY, cx, cy, coral, m.dayCount > 90 ? 2.5 : 4);
      ctx.beginPath();
      ctx.arc(cx, cy, m.dayCount > 90 ? 2 : m.dayCount > 40 ? 3.5 : 5.5, 0, Math.PI * 2);
      ctx.fillStyle = coral; ctx.fill();
      if (m.dayCount <= 7) text(show(row.mean), cx, cy - 23, 22, colors[2], 600, 'center');
      prev = day; prevX = cx; prevY = cy;
    }
  }

  const summaryBottom = (m, rowHeight) => 784 + m.bySlot.length * rowHeight;
  function summary(d, m, rowHeight) {
    const {text, box, line} = d, s = m.summary;
    box(left, 152, width, 126, '#F0F4F8', 18);
    const metrics = [
      ['测量次数', s.count], ['平均血糖', show(s.mean)], ['最低值', show(s.range[0])],
      ['最高值', show(s.range[1])], ['目标内占比', percent(s)]
    ];
    metrics.forEach(([label, value], i) => {
      const x = left + (i + 0.5) * width / metrics.length;
      if (i) line(x - width / 10, 177, x - width / 10, 253, '#D4DEE8');
      text(label, x, 188, 23, muted, 500, 'center');
      text(value, x, 237, 39, i === 1 ? colors[2] : ink, 700, 'center', 173);
    });
    text(`可评估 ${s.eligible} 次     目标内 ${s.inside} 次     高于目标 ${s.high} 次     低于目标 ${s.low} 次     未设目标 ${s.count - s.eligible} 次`, left, 310, 23, muted, 400, 'left', width);
    trend(d, m);
    text('分时段统计', left, 631, 29, ink, 700);
    text('差值为配对平均值，括号内为配对次数', right, 632, 21, muted, 400, 'right');
    const cols = [left + 13, 264, 358, 494, 649, 811, 956];
    const limits = [169, 68, 80, 143, 144, 160, 132];
    box(left, 663, width, 46, '#30475E', 8);
    ['测量时段', '次数', '均值', '最低–最高', '个人目标', '目标内 / 可评估', '餐后差值'].forEach((v, j) =>
      text(v, cols[j], 686, 22, '#fff', 600, j ? 'center' : 'left', limits[j]));
    m.bySlot.forEach((x, i) => {
      const top = 709 + i * rowHeight;
      if (i % 2) box(left, top, width, rowHeight, light);
      const cells = [x.label, x.count, show(x.mean), span(x.range), span(x.goal), fraction(x),
        x.pairs ? signed(x.delta) + ' (' + x.pairs + ')' : dash];
      cells.forEach((v, j) => text(v, cols[j], top + rowHeight / 2, 23, ink,
        j === 2 ? 700 : 400, j ? 'center' : 'left', limits[j]));
    });
    const end = 709 + m.bySlot.length * rowHeight;
    line(left, end, right, end);
    text(rule, left, end + 27, 21, muted, 400, 'left', width);
    text(pairing, left, end + 59, 21, muted, 400, 'left', width);
  }

  function splitLines(ctx, str, max) {
    const lines = [];
    for (const part of str.split(/\r?\n/)) {
      let line = '';
      for (const ch of part) {
        if (line && ctx.measureText(line + ch).width > max) {
          lines.push(line);
          line = '';
        }
        line += ch;
      }
      lines.push(line);
    }
    return lines;
  }

  function paginate(ctx, m, pdf) {
    const limit = (pdf ? A4 : LIMIT) - 88;
    setFont(ctx, 22, 400);
    const parts = [];
    let previous = null, shade = false;
    for (const row of m.rows) {
      const note = notes.filter(([k]) => row[k]).map(([k, name]) => name + ' ' + row[k]).join('  ·  ');
      const lines = splitLines(ctx, note || dash, 352);
      if (previous && previous !== row.date) shade = !shade;
      previous = row.date;
      for (let i = 0; i < lines.length; i += 10) {
        const group = lines.slice(i, i + 10);
        parts.push({row, shade, lines: group, continuation: i > 0, height: 18 + group.length * 30});
      }
    }
    const pages = [];
    let rh = 45;
    const total = parts.reduce((sum, r) => sum + r.height, 0);
    if (pdf && summaryBottom(m, rh) + 131 + total > limit) {
      rh = Math.min(69, Math.floor((limit - 784) / Math.max(m.bySlot.length, 1)));
      pages.push({rows: [], rh, height: A4});
    }
    let i = 0;
    while (i < parts.length) {
      const top = pages.length ? 165 : summaryBottom(m, rh) + 53;
      const rows = [];
      let bottom = top + 77;
      while (i < parts.length && bottom + parts[i].height <= limit) {
        bottom += parts[i].height;
        rows.push(parts[i++]);
      }
      if (!rows.length) throw new Error('记录过长，请缩短导出的日期范围。');
      pages.push({rows, top, rh, height: pdf ? A4 : bottom + 88});
    }
    return pages;
  }

  function details(d, page, m) {
    const {text, box, line} = d, {rows, top} = page;
    text('测量明细', left, top, 29, ink, 700);
    text('共 ' + m.rows.length + ' 次测量，按日期和时间排列', right, top, 21, muted, 400, 'right');
    box(left, top + 29, width, 48, '#30475E', 8);
    const xs = [left + 12, 219, 299, 501, 558, 658];
    const limits = [142, 73, 137, 62, 96, 356];
    ['日期', '时间', '测量时段', '血糖值', '目标状态', '饮食、用药、运动及身体情况'].forEach((v, j) =>
      text(v, xs[j], top + 53, 22, '#fff', 600, j === 3 ? 'right' : 'left', limits[j]));
    let y = top + 77;
    for (const {row: r, lines, continuation, height, shade} of rows) {
      if (shade) box(left, y, width, height, light);
      const cells = [r.date, r.time, r.label, continuation ? '续' : show(r.value), continuation ? '' : state[r.status]];
      cells.forEach((v, j) => text(v, xs[j], y + 25, j === 3 ? 25 : 22,
        j === 4 ? colors[r.status] : ink, j === 3 ? 700 : 400, j === 3 ? 'right' : 'left', limits[j]));
      lines.forEach((str, i) => text(str, xs[5], y + 25 + i * 30, 22, str === dash ? muted : ink, 400, 'left', limits[5]));
      y += height;
      line(left, y, right, y, '#D8E2EB', 1);
    }
  }

  function canvasBlob(canvas, mime) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob && blob.type === mime ? resolve(blob) :
        reject(new Error('此浏览器无法生成图片，请缩短日期范围或改用 Excel。')), mime, 0.94);
    });
  }

  // A4 PDF with a single self-contained JPEG per page, so Chinese text needs no installed PDF fonts.
  function makePDF(images, w, h) {
    const parts = [], offsets = [0];
    let length = 0;
    const append = v => {
      const bytes = typeof v === 'string' ? encode(v) : v;
      parts.push(bytes);
      length += bytes.length ?? bytes.size;
    };
    const obj = (id, body, stream) => {
      offsets[id] = length;
      append(id + ' 0 obj\n' + body + '\n');
      if (stream) { append('stream\n'); append(stream); append('\nendstream\n'); }
      append('endobj\n');
    };
    append('%PDF-1.4\n%âãÏÓ\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, `<< /Type /Pages /Count ${images.length} /Kids [${images.map((_, i) => (3 + i * 3) + ' 0 R').join(' ')}] >>`);
    images.forEach((image, i) => {
      const id = 3 + i * 3;
      obj(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im ${id+1} 0 R >> >> /Contents ${id+2} 0 R >>`);
      obj(id + 1, `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.size} >>`, image);
      const stream = encode('q 595.28 0 0 841.89 0 0 cm /Im Do Q');
      obj(id + 2, `<< /Length ${stream.length} >>`, stream);
    });
    const xref = length;
    append(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
    for (const offset of offsets.slice(1)) append(String(offset).padStart(10, '0') + ' 00000 n \n');
    append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(parts, {type: 'application/pdf'});
  }

  async function visual(m, pdf) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', {alpha: false});
    if (!ctx || !canvas.toBlob) throw new Error('此浏览器无法生成图像，请尝试 Excel。');
    const pages = paginate(ctx, m, pdf), scale = pdf ? 1.5 : 1, images = [];
    try {
      canvas.width = WIDTH * scale;
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i], height = page.height;
        canvas.height = height * scale;
        ctx.scale(scale, scale);
        const d = drawing(ctx);
        d.box(0, 0, WIDTH, height, '#fff');
        header(d, m);
        if (!i) summary(d, m, page.rh);
        if (page.rows.length) details(d, page, m);
        d.line(left, height - 66, right, height - 66);
        d.text('糖记  ·  个人测量记录' + (m.demo ? '  ·  示例数据' : ''), left, height - 35, 21, muted, 500);
        d.text((i + 1) + ' / ' + pages.length, right, height - 35, 22, muted, 600, 'right');
        images.push(await canvasBlob(canvas, pdf ? 'image/jpeg' : 'image/png'));
      }
      return pdf ? makePDF(images, canvas.width, canvas.height) : images.length === 1 ? images[0] : images;
    } finally {
      canvas.width = canvas.height = 1;
    }
  }

  window.makeReport = async (type, model) => {
    const data = prepare(model);
    if (type === 'xlsx') return spreadsheet(data);
    if (type === 'png' || type === 'pdf') return visual(data, type === 'pdf');
    throw new Error('请选择 Excel、PDF 或长图。');
  };
})();

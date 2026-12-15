// 서명 획을 선으로 그리는 공통 코드. 등록 화면(캔버스)과 관리자 출력(SVG)이 같은 모양을 쓴다.
window.doanSign = {
  W: 1000, H: 500, LINE: 9,
  path(strokes) {
    const out = [];
    for (const s of strokes) {
      out.push('M' + s[0] + ' ' + s[1]);
      if (s.length === 2) { out.push('h.1'); continue; }
      for (let i = 2; i < s.length - 2; i += 2) out.push('Q' + s[i] + ' ' + s[i + 1] + ' ' + (s[i] + s[i + 2]) / 2 + ' ' + (s[i + 1] + s[i + 3]) / 2);
      out.push('L' + s[s.length - 2] + ' ' + s[s.length - 1]);
    }
    return out.join('');
  }
};

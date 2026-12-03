/* Konversi tanggal Gregorian -> kalender Saka (Saka civil / Indian National Calendar).
   Dihitung langsung dari tanggal perangkat, tidak ada yang ditulis permanen.
   Contoh: 31 Oktober 2026  ->  9 Kartika 1948 Saka                            */
(function () {
  const L = window.LIVING;
  const MONTHS = ['Chaitra','Vaisakha','Jyaistha','Asadha','Sravana','Bhadra','Asvina','Kartika','Agrahayana','Pausa','Magha','Phalguna'];
  const EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const isLeap = y => (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0));
  const utc = (y, m, d) => Date.UTC(y, m, d);

  function saka(date) {
    const y = date.getFullYear();
    const today = utc(y, date.getMonth(), date.getDate());
    let gy = y;                                   // tahun Gregorian tempat tahun Saka ini dimulai
    if (today < utc(y, 2, isLeap(y) ? 21 : 22)) gy = y - 1;
    const leap = isLeap(gy);
    let day = Math.round((today - utc(gy, 2, leap ? 21 : 22)) / 86400000);   // 0-based
    const lens = [leap ? 31 : 30, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 30];
    let m = 0;
    while (m < 11 && day >= lens[m]) { day -= lens[m]; m++; }
    return { day: day + 1, month: MONTHS[m], year: gy - 78 };
  }

  L.Calendar = {
    saka,
    format(date) {
      date = date || new Date();
      const s = saka(date);
      return {
        gregorian: date.getDate() + ' ' + EN[date.getMonth()] + ' ' + date.getFullYear(),
        saka: s.day + ' ' + s.month + ' ' + s.year + ' Saka'
      };
    }
  };
})();

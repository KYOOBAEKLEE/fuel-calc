// 기름값(주유비) 계산 — 확인일 2026-12-08. 계산식은 거리 ÷ 연비 × 리터당 가격이라 해마다 바뀌지 않는다.
// 기본 유가만 바뀐다: 오피넷(한국석유공사) 2026년 11월 넷째 주 전국 주유소 평균 판매가격.
var PRICES = { gasoline: 1854.1, diesel: 1841.1, lpg: null, asOf: '2026년 11월 넷째 주', src: 'https://www.opinet.co.kr/' };

function ok(x) { return typeof x === 'number' && isFinite(x) && x > 0; }
// 한 번 주행: 거리(km)·연비(km/L)·유가(원/L), 왕복이면 2배, 인원수로 나눈 1인당(원 단위 올림 → 모아서 모자라지 않게)
function trip(km, eff, price, round, people) {
  if (!ok(km) || !ok(eff) || !ok(price)) return null;
  var dist = km * (round ? 2 : 1), liters = dist / eff, cost = Math.round(liters * price), n = Math.max(1, Math.floor(people || 1));
  return { dist: dist, liters: liters, cost: cost, perPerson: Math.ceil(cost / n), people: n, perKm: price / eff };
}
// 출퇴근: 편도 거리 × 2 × 한 달 출근일수
function commute(oneWay, days, eff, price) {
  if (!ok(oneWay) || !ok(days) || !ok(eff) || !ok(price)) return null;
  var dist = oneWay * 2 * days, liters = dist / eff, month = Math.round(liters * price);
  return { dist: dist, liters: liters, month: month, year: month * 12 };
}
// 금액만큼 넣으면 몇 L, 몇 km
function byMoney(won, price, eff) {
  if (!ok(won) || !ok(price)) return null;
  var liters = won / price;
  return { liters: liters, km: ok(eff) ? liters * eff : null };
}
// 리터만큼 넣으면 얼마
function byLiters(liters, price) { return ok(liters) && ok(price) ? Math.round(liters * price) : null; }
// 가득 주유법 실연비: 지난 가득 주유 뒤 달린 거리 ÷ 이번에 채운 리터
function mileage(km, liters) {
  if (!ok(km) || !ok(liters)) return null;
  var eff = km / liters;
  return { eff: eff, per100: 100 / eff };
}
if (typeof module !== 'undefined') module.exports = { PRICES: PRICES, trip: trip, commute: commute, byMoney: byMoney, byLiters: byLiters, mileage: mileage };

if (typeof require !== 'undefined' && require.main === module) {
  var a = require('assert'), near = function (x, y, e) { a.ok(Math.abs(x - y) < (e || 1e-9), x + ' != ' + y); };
  // 본문 예시 1: 400km 편도, 연비 12km/L, 휘발유 1,854.1원 → 33.33L, 61,803원
  var t = trip(400, 12, PRICES.gasoline, false, 1);
  near(t.liters, 33.3333333, 1e-6); a.strictEqual(t.cost, 61803);
  // 왕복 + 4명 → 800km, 123,607원(123,606.67 반올림), 1인당 30,902원(올림, 4명 합이 총액 이상)
  t = trip(400, 12, PRICES.gasoline, true, 4);
  a.strictEqual(t.dist, 800); a.strictEqual(t.cost, 123607); a.strictEqual(t.perPerson, 30902); a.ok(t.perPerson * 4 >= t.cost);
  near(t.perKm, 154.508333, 1e-5);
  // 본문 예시 2: 출퇴근 편도 20km, 22일, 연비 12, 1,854.1원 → 880km, 135,967원/월, 1,631,604원/년
  var c = commute(20, 22, 12, PRICES.gasoline);
  a.strictEqual(c.dist, 880); a.strictEqual(c.month, 135967); a.strictEqual(c.year, 1631604);
  // 본문 예시 3: 5만원 → 26.97L, 연비 12면 323.6km
  var m = byMoney(50000, PRICES.gasoline, 12); near(m.liters, 26.9672617, 1e-6); near(m.km, 323.6071, 1e-3);
  a.strictEqual(byMoney(50000, PRICES.gasoline, 0).km, null);
  // 경유 40L → 73,644원
  a.strictEqual(byLiters(40, PRICES.diesel), 73644);
  // 본문 예시 4: 가득 주유법 520km ÷ 40L = 13km/L, 100km당 7.69L
  var g = mileage(520, 40); near(g.eff, 13); near(g.per100, 7.6923077, 1e-6);
  // 잘못된 입력은 null (NaN이 화면에 나오지 않게)
  a.strictEqual(trip(0, 12, 1800), null); a.strictEqual(trip(100, 0, 1800), null); a.strictEqual(trip(100, 12, null), null);
  a.strictEqual(commute(10, 0, 12, 1800), null); a.strictEqual(mileage(100, 0), null); a.strictEqual(byLiters(-1, 1800), null);
  // 무작위 1만 회: 1인당 × 인원 ≥ 총액, 그 차이는 인원수 미만
  for (var i = 0; i < 10000; i++) {
    var k = 1 + Math.random() * 1000, e = 3 + Math.random() * 25, p = 900 + Math.random() * 1500, n = 1 + (i % 7);
    var r = trip(k, e, p, i % 2 === 0, n);
    a.ok(r.perPerson * n >= r.cost && r.perPerson * n - r.cost < n);
    a.ok(Math.abs(r.cost - r.dist / e * p) <= 0.5 + 1e-6);
  }
  console.log('ok 기름값 계산 검증 통과');
}

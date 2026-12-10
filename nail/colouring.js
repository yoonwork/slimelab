// Original closed outlines. Their drawing order also determines which region receives ink.
const petal = 'M0 -5 C-21 -16 -14 -40 0 -41 C14 -40 21 -16 0 -5Z';
function ellipsePath(x, y, rx, ry) {
    return 'M' + (x - rx) + ' ' + y + 'a' + rx + ' ' + ry + ' 0 1 0 ' + (2 * rx) + ' 0a' + rx + ' ' + ry + ' 0 1 0 ' + (-2 * rx) + ' 0Z';
}
function region(d, angle = 0) { return { d, angle }; }
const coloringPages = [
    ['데이지', Array.from({ length: 8 }, (_, i) => region(petal, i * 45)).concat(region(ellipsePath(0, 0, 11, 11)))],
    ['딸기', ['M-32 -13 Q0 -41 32 -13 Q36 9 3 42 Q-10 46 -30 10Z', 'M0 -17 Q-25 -9 -26 -23 L-9 -22 -15 -35 0 -27 8 -41 10 -25 27 -30 19 -18 28 -12Z', ...[[0, 0], [-13, 7], [12, 10], [0, 23]].map(([x, y]) => ellipsePath(x, y, 2.5, 4))]],
    ['구름', ['M-29 13 C-50 8 -40 -14 -26 -13 C-23 -32 4 -35 13 -18 C33 -27 49 0 31 13 Q0 23 -29 13Z', 'M-16 21 Q-28 36 -16 37 Q-7 37 -16 21Z', 'M11 20 Q0 35 11 35 Q20 35 11 20Z']],
    ['곰돌이', [ellipsePath(-25, -21, 13, 14), ellipsePath(25, -21, 13, 14), ellipsePath(0, 2, 33, 30), ellipsePath(0, 13, 14, 10), ellipsePath(-12, -4, 3, 4), ellipsePath(12, -4, 3, 4), ellipsePath(0, 9, 4, 3)]],
    ['고양이', ['M-32 -1 L-32 -34 -12 -22 Q0 -27 14 -20 L33 -35 31 -1 C44 35 -43 40 -32 -1Z', 'M-27 -26 L-17 -20 -27 -15Z', 'M27 -26 L17 -19 27 -15Z', ellipsePath(-12, 0, 4, 5), ellipsePath(12, 0, 4, 5), 'M-5 9 Q0 6 5 9 L0 14Z']],
    ['별', ['M0 -41 L11 -14 40 -11 18 8 25 37 0 22 -25 37 -18 8 -40 -11 -11 -14Z', 'M0 -22 L6 -8 21 -6 9 4 13 20 0 12 -13 20 -9 4 -21 -6 -6 -8Z']],
    ['초승달', ['M12 -37 C-40 -37 -47 26 -3 37 Q21 45 37 23 C1 32 -15 -13 12 -37Z', 'M22 -24 L25 -17 33 -16 27 -11 28 -3 22 -7 15 -3 17 -11 10 -16 19 -17Z']],
    ['하트', ['M0 36 C-64 -7 -25 -47 0 -19 C30 -49 61 -6 0 36Z', 'M0 19 C-33 -4 -15 -25 0 -10 C15 -25 32 -4 0 19Z']],
    ['체리', ['M-21 13 Q-8 -11 7 -34 L12 -32 Q7 -10 23 7 L18 11 Q8 0 6 -19 Q-6 0 -16 16Z', 'M8 -32 Q28 -43 35 -29 Q20 -17 8 -32Z', ellipsePath(-19, 20, 17, 16), ellipsePath(20, 15, 16, 17)]],
    ['나비', ['M-2 0 C-58 -64 -51 5 -14 7 Q-49 3 -30 30 Q-11 42 -2 9Z', 'M2 0 C58 -64 51 5 14 7 Q49 3 30 30 Q11 42 2 9Z', ellipsePath(-23, -11, 8, 10), ellipsePath(23, -11, 8, 10), ellipsePath(0, 3, 4, 21)]],
    ['튤립', ['M-2 7 H3 V39 H-2Z', 'M0 34 Q-30 30 -30 8 Q-10 10 0 34Z', 'M2 37 Q26 34 32 12 Q10 15 2 37Z', 'M-28 -31 L-8 -20 0 -38 10 -20 28 -32 Q32 12 0 13 Q-31 11 -28 -31Z', 'M-26 -29 Q0 -14 7 10 Q-26 13 -26 -29Z']],
    ['나뭇잎', ['M-28 32 Q-48 -18 35 -36 Q41 34 -28 32Z', 'M-28 32 Q-2 0 35 -36 Q13 0 -28 32Z', 'M-12 13 Q-24 3 -22 -6 Q-7 0 -12 13Z', 'M2 0 Q5 -12 1 -21 Q-6 -12 2 0Z', 'M1 7 Q17 11 24 0 Q9 -1 1 7Z']]
].map(([name, regions]) => ({ name, regions: regions.map(r => typeof r === 'string' ? region(r) : r).map(r => ({ ...r, path: new Path2D(r.d) })) }));
function pageTransform(page) { return [page.x, page.y, page.size, page.size / page.aspect]; }
function drawPage(c, page, part = '') { // part: 'fill' 칸 색만, 'line' 선만, '' 둘 다
    const design = coloringPages[page.id];
    if (!design)
        return;
    c.save();
    const [x, y, w, h] = pageTransform(page);
    c.translate(x, y);
    c.scale(w / 88, h / 88);
    c.lineJoin = 'round';
    design.regions.forEach((r, i) => { c.save(); c.rotate(r.angle * Math.PI / 180); c.fillStyle = page.inks[i] || '#fff8ed'; if (part !== 'line') c.fill(r.path); c.strokeStyle = '#814e61'; c.lineWidth = 1.7; c.stroke(r.path); c.restore(); });
    c.restore();
}
const hitContext = document.createElement('canvas').getContext('2d');
function fillPage(n, q) {
    const page = n.page;
    if (!page)
        return false;
    const [x, y, w, h] = pageTransform(page), px = (q.x - x) * 88 / w, py = (q.y - y) * 88 / h;
    const list = coloringPages[page.id].regions;
    for (let i = list.length - 1; i >= 0; i--) {
        const r = list[i], a = r.angle * Math.PI / 180;
        if (hitContext.isPointInPath(r.path, px * Math.cos(a) + py * Math.sin(a), py * Math.cos(a) - px * Math.sin(a))) {
            if (page.inks[i] !== colors[ci]) {
                page.inks[i] = colors[ci];
                audio('bubble');
            }
            return true;
        }
    }
    return false;
}

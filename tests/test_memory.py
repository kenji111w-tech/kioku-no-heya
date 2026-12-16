"""② 記憶の部屋の通しテスト（Playwright / python）
使い方:  python3 tests/test_memory.py [--no-shots] [名前の一部]
nou-tore と同じ親フォルダに並べて置くこと（共有の記録・スタンプを確かめるため）。"""
import json
import sys
import time

from playwright.sync_api import sync_playwright
from helpers import (BROKEN, NO_STORAGE, check, new_page, no_health_words, no_overflow, page_errors, pwa_checks,
                     shot, start_server, stored, summary)

R = "kioku-no-heya/"


def q(pg):
    return pg.evaluate("__memory.question()")


def wait_phase(pg, ph, timeout=12000):
    pg.wait_for_function("__memory.phase()===%s" % json.dumps(ph), timeout=timeout)


def tap_cell(pg, cell):
    pg.locator('#board [data-cell="%d"]' % cell).dispatch_event("pointerdown")


def wrong_cell(cur):
    bad = set(c for ch in cur["changes"] for c in ch["cells"])
    return [c for c in range(16) if c not in bad][0]


def answer(pg, ok=True, how="dispatch"):
    wait_phase(pg, "ask")
    cur = q(pg)
    if ok:
        for ch in cur["changes"]:
            if how == "tap":
                pg.locator('#board [data-cell="%d"]' % ch["cells"][0]).tap()
            else:
                tap_cell(pg, ch["cells"][0])
    else:
        tap_cell(pg, wrong_cell(cur))
    return cur


def test_first_play(browser, base):
    print("[1] お手本 → 10問 → 結果・記録・むずかしさ・上級")
    ctx, pg = new_page(browser, base)
    pg.goto(base + R)
    check("最初の1回は お手本が出る", pg.is_visible("#tut"))
    pg.wait_for_selector("#tut-actions:not([hidden])", timeout=12000)
    check("お手本：変化を光らせて見せる", pg.locator("#tut-board .cell.glow").count() == 1)
    check("健康効果をうたう言葉がない", no_health_words(pg.inner_text("body")))
    check("絵文字を使わず図形（SVG）で描く", pg.locator("#hero .item").count() == 7 and not any(ord(ch) > 0x1F000 for ch in pg.inner_text("#hero")))
    pg.click("#tut-start")
    check("お手本を見たことを保存", stored(pg)["tutorial"].get("memory") is True)
    wait_phase(pg, "look")
    cur = q(pg)
    check("1問目は 物4こ", sum(1 for s in cur["room"] if s != "-") == 4, cur["room"])
    answer(pg, True, how="tap")
    pg.wait_for_timeout(100)
    s1 = int(pg.inner_text("#score"))
    check("正解＝基本100点＋早さ（0〜50）", 100 <= s1 <= 150, s1)
    check("正解で 光る＋せいかい表示", pg.locator("#board .cell.glow.ok").count() >= 1 and "せいかい" in pg.inner_text("#msg"))
    for i in range(2, 11):
        wait_phase(pg, "look")
        if i == 2:
            pg.wait_for_timeout(600)
            shot(pg, "memory-look.png")
        wait_phase(pg, "ask")
        if i == 2:
            pg.wait_for_timeout(150)
            shot(pg, "memory-changed.png")
        if i == 10:
            n10 = sum(1 for s in q(pg)["room"] if s != "-")
            check("10問目は 物12こ（Lv.1）", n10 == 12, n10)
        if i == 9:
            before = int(pg.inner_text("#score"))
            answer(pg, False)
            pg.wait_for_timeout(500)
            check("不正解：点はふえない・正解の場所を光らせる", int(pg.inner_text("#score")) == before
                  and pg.locator("#board .cell.glow.ans").count() >= 1 and "ざんねん" in pg.inner_text("#msg"))
            shot(pg, "memory-answer.png")
        else:
            answer(pg, True)
    pg.wait_for_selector("#scr-result:not([hidden])", timeout=8000)
    res = pg.inner_text("#scr-result")
    check("結果：正解 9/10", pg.inner_text("#res-correct").replace("\n", "") == "9/10", pg.inner_text("#res-correct"))
    check("むずかしさが上がる", "Lv.2 に あがりました" in res)
    check("上級が開く", "上級モードが ひらきました" in res)
    st = stored(pg)
    m = st["games"]["memory"]["modes"]["normal"]
    check("記録（ベスト・前回・日ごと）", m["best"] == int(pg.inner_text("#res-num").replace("点", "").strip()) and m["last"]["correct"] == 9 and len(m["daily"]) == 1)
    today = pg.evaluate("NT.today()")
    check("スタンプが押される（共有の形式）", "memory" in st["stamps"].get(today, []))
    text = pg.inner_text("#share-text")
    check("共有文（ネタバレなし）", "記憶の部屋" in text and "9/10" in text and "ねこ" not in text and "とけい" not in text, text)
    pg.click("#res-ready")
    check("上級が選べる", "locked" not in pg.get_attribute('[data-mode="hard"]', "class"))
    check("ふつう Lv.2", "Lv.2" in pg.inner_text("#lv-label"))
    pg.click("#start")
    wait_phase(pg, "look")
    check("2回目はお手本なし・Lv.2 は物が多めから", pg.is_hidden("#tut") and sum(1 for s in q(pg)["room"] if s != "-") == 5)
    pg.click("#quit")
    check("やめると最初の画面（記録しない）", pg.is_visible("#scr-ready") and stored(pg)["games"]["memory"]["modes"]["normal"]["plays"] == 1)
    pg.click("#open-records")
    check("きろく画面（ベスト・前回・グラフ）", pg.is_visible("#records") and pg.locator('#records .rec-panel[data-mode="normal"] .spark').count() == 1
          and str(m["best"]) in pg.inner_text('#records .rec-panel[data-mode="normal"]'))
    pg.click("#records [data-close]")
    pg.click("#open-stamps")
    check("スタンプカード", pg.locator("#stampcard .cal-cell.stamped").count() == 1)
    pg.click("#stampcard [data-close]")

    # nou-tore のトップでも同じ記録・スタンプ
    pg.goto(base + "nou-tore/index.html")
    check("nou-tore トップに②のベストとスタンプ", "ベスト" in pg.inner_text('a[data-game="memory"]') and pg.inner_text("#stamp-mini") == "今月 1日")
    ctx.close()


def test_hard_and_levels(browser, base):
    print("[2] 上級（2か所）・むずかしさの数字")
    ctx, pg = new_page(browser, base, storage=json.dumps({"tutorial": {"memory": True}, "settings": {"se": False, "bgm": False},
                                                          "games": {"memory": {"extra": {"hardOpen": True}}}}))
    pg.goto(base + R)
    sp = pg.evaluate("[1,5].map(L=>[0,9].map(i=>__memory.stageParams(L,i)))")
    check("Lv.1：物4→12・表示3秒→1.5秒", sp[0][0] == {"items": 4, "show": 3000} and sp[0][1] == {"items": 12, "show": 1500}, sp)
    check("Lv.5：はじめから少しむずかしい", sp[1][0]["items"] > 4 and sp[1][0]["show"] < 3000 and sp[1][1] == {"items": 12, "show": 1500}, sp)
    pg.click('[data-mode="hard"]')
    pg.click("#start")
    wait_phase(pg, "ask")
    cur = q(pg)
    check("上級は変化が2か所", len(cur["changes"]) == 2, cur["changes"])
    tap_cell(pg, cur["changes"][0]["cells"][0])
    pg.wait_for_timeout(100)
    check("1か所だけでは まだ（つづけて さがす）", pg.evaluate("__memory.phase()") == "ask" and pg.inner_text("#score") == "0")
    tap_cell(pg, cur["changes"][1]["cells"][0])
    pg.wait_for_timeout(100)
    s = int(pg.inner_text("#score"))
    check("2か所で正解（基本150点＋早さ）", 150 <= s <= 200, s)
    pg.click("#quit")
    ctx.close()


def test_generation(browser, base):
    print("[3] 生成のきまり（1000回）")
    ctx, pg = new_page(browser, base, storage=json.dumps({"tutorial": {"memory": True}}))
    pg.goto(base + R)
    r = pg.evaluate("""(function(){
      var bad=[], kinds={}, s=__memory.sig;
      for (var t=0;t<1000;t++){
        var n=4+(t%9), k=1+(t%2);
        var room=__memory.genRoom(1000+t,n);
        var cnt=room.filter(Boolean).length;
        if(cnt!==n){bad.push(['count',t,cnt]);continue;}
        var ch=__memory.genChange(5000+t,room,k);
        if(ch.changes.length!==k){bad.push(['k',t]);continue;}
        var diff=[];for(var c=0;c<16;c++) if(s(room[c])!==s(ch.after[c])) diff.push(c);
        var want=[];ch.changes.forEach(function(x){x.cells.forEach(function(c){want.push(c);});kinds[x.kind]=(kinds[x.kind]||0)+1;
          if(x.kind==='color'){var a=room[x.at],b=ch.after[x.at]; if(!a||!b||a.type!==b.type||a.color===b.color||a.pat===b.pat) bad.push(['color',t]);}
          if(x.kind==='moved'){ if(x.from===x.at||!room[x.from]||ch.after[x.from]||s(room[x.from])!==s(ch.after[x.at])) bad.push(['moved',t]);}
          if(x.kind==='gone'&&(!room[x.at]||ch.after[x.at])) bad.push(['gone',t]);
          if(x.kind==='added'&&(room[x.at]||!ch.after[x.at])) bad.push(['added',t]);});
        want.sort(function(a,b){return a-b;});
        if(diff.join()!==want.join()) bad.push(['diff',t,diff,want]);
        // 同じ種類・同じ色の物が2つ ない（どれが変わったか分かる）
        var seen={};ch.after.forEach(function(it){if(!it)return;var key=it.type+':'+it.color;if(seen[key])bad.push(['dup',t]);seen[key]=1;});
      }
      return {bad:bad.slice(0,5),nbad:bad.length,kinds:kinds};})()""")
    check("変化が必ず見分けられる（消えた/増えた/動いた≧1マス/色＋模様）1000回", r["nbad"] == 0, r)
    check("4種類の変化がすべて出る", all(r["kinds"].get(k, 0) > 100 for k in ("gone", "added", "moved", "color")), r["kinds"])
    ctx.close()


def test_challenge(browser, base):
    print("[4] 今日のチャレンジ（同じ日は同じ問題）・つぎのゲームへ")
    seqs = []
    for touch in (True, False):
        ctx, pg = new_page(browser, base, storage=json.dumps({"tutorial": {"memory": True}}), touch=touch)
        pg.goto(base + R + "?challenge=1")
        check("チャレンジの表示（モード選択なし）", pg.is_visible("#ch-banner") and pg.is_hidden("#modes"))
        pg.click("#start")
        seq = []
        for i in range(2):
            wait_phase(pg, "ask")
            cur = q(pg)
            seq.append((cur["room"], [c["cells"] for c in cur["changes"]]))
            answer(pg, True)
        seqs.append(seq)
        if touch:
            for i in range(8):
                answer(pg, i % 3 != 0)
            pg.wait_for_selector("#scr-result:not([hidden])", timeout=8000)
            nxt = pg.get_attribute("#ch-next", "href")
            check("結果に「つぎの ゲームへ」③", nxt == "../keisan-domino/?challenge=1", nxt)
            check("チャレンジの記録", pg.evaluate("NT.store.challenge().scores.memory") == int(pg.inner_text("#res-num").replace("点", "").strip()))
            text = pg.inner_text("#share-text")
            check("チャレンジ共有文", "今日のチャレンジ" in text and "② " in text and "/nou-tore/" in text, text)
            pg.goto(base + R + "?challenge=1")
            check("2回目は記録ずみの表示", "きろくずみ" in pg.inner_text("#ch-banner"))
        else:
            pg.click("#quit")
        ctx.close()
    check("同じ日は同じ問題（別の端末でも）", seqs[0] == seqs[1])


def test_broken_storage(browser, base):
    print("[5] localStorage が空・壊れている・使えない")
    cases = dict(BROKEN)
    cases["空"] = None
    for name, raw in list(cases.items()) + [("使えない", "NOSTORE")]:
        before = len(page_errors)
        if raw == "NOSTORE":
            ctx, pg = new_page(browser, base, init=NO_STORAGE)
        else:
            ctx, pg = new_page(browser, base, storage=raw)
        pg.goto(base + R)
        if pg.is_visible("#tut"):
            pg.click("#tut-skip")
        pg.click("#start")
        answer(pg, True)
        pg.wait_for_timeout(100)
        ok = int(pg.inner_text("#score")) >= 100
        pg.click("#quit")
        check("%s でも動く" % name, ok and len(page_errors) == before, page_errors[before:])
        ctx.close()


def test_widths(browser, base):
    print("[6] 幅 320 / 390 / 430：はみ出さない・12こでも押せる")
    for w, h in ((320, 568), (390, 844), (430, 932)):
        ctx, pg = new_page(browser, base, width=w, height=h, storage=json.dumps({"tutorial": {"memory": True}, "settings": {"se": False, "bgm": False}}))
        pg.goto(base + R)
        a = no_overflow(pg)
        pg.click("#show-tut")
        pg.wait_for_selector("#tut-actions:not([hidden])", timeout=12000)
        tbox = pg.evaluate("(function(){var r=document.querySelector('.tut-box').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth})()")
        pg.click("#tut-skip")
        pg.click("#start")
        wait_phase(pg, "ask")
        b = no_overflow(pg)
        cells = pg.evaluate("""(function(){var r=[].slice.call(document.querySelectorAll('#board .cell')).map(function(c){var x=c.getBoundingClientRect();return [x.width,x.height,x.bottom];});
            return {min:Math.min.apply(null,r.map(function(v){return Math.min(v[0],v[1]);})),bottom:Math.max.apply(null,r.map(function(v){return v[2];}))};})()""")
        msg_in = pg.evaluate("document.querySelector('#msg').getBoundingClientRect().top < innerHeight")
        pg.click("#quit")
        check("幅%d：はみ出しなし・マス%.0fpx（≧56）・盤が画面内・お手本が画面内" % (w, cells["min"]), a and b and cells["min"] >= 56 and cells["bottom"] <= h + 1 and msg_in and tbox,
              dict(ready=a, play=b, cells=cells, msg=msg_in, tut=tbox))
        ctx.close()


def test_settings_pwa(browser, base):
    print("[7] 設定（共有）・BGM・ホーム画面用")
    ctx, pg = new_page(browser, base, storage=json.dumps({"tutorial": {"memory": True}, "settings": {"se": True, "bgm": False}}))
    pg.goto(base + R)
    pg.click("#open-settings")
    check("nou-tore と同じ設定を読む（BGM OFF）", pg.locator('#settings [data-setting="bgm"]').inner_text() == "OFF")
    pg.locator('#settings [data-setting="bgm"]').click()
    pg.click("#settings [data-close]")
    pg.click("#start")
    wait_phase(pg, "look")
    check("BGM ON ならゲーム中に鳴る", pg.evaluate("NT.sound.isBgmPlaying()"))
    pg.click("#quit")
    check("やめたら BGM 止まる", not pg.evaluate("NT.sound.isBgmPlaying()"))
    pwa_checks(pg, R)
    ctx.close()


def test_stale_timeout(browser, base):
    print("[8] 前の問題の 時間ぎれが 次の問題で 発火しない")
    ctx, pg = new_page(browser, base)
    pg.goto(base + R)
    pg.wait_for_selector("#tut-actions:not([hidden])", timeout=12000)
    pg.click("#tut-start")
    wait_phase(pg, "ask", timeout=15000)
    t0 = time.time()
    answer(pg, True)
    wait_phase(pg, "ask", timeout=15000)
    i2 = q(pg)["i"]
    rest = 11.0 - (time.time() - t0)
    if rest > 0:
        pg.wait_for_timeout(int(rest * 1000))
    check("1問目から10秒すぎても 2問目は 時間ぎれに ならない", pg.evaluate("__memory.phase()") == "ask" and q(pg)["i"] == i2 and "時間ぎれ" not in pg.inner_text("#msg"))
    ctx.close()


def main():
    srv, base = start_server()
    t0 = time.time()
    only = [a for a in sys.argv[1:] if not a.startswith("--")]
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for fn in (test_first_play, test_hard_and_levels, test_generation, test_challenge, test_broken_storage, test_widths, test_settings_pwa, test_stale_timeout):
            if only and not any(o in fn.__name__ for o in only):
                continue
            try:
                fn(browser, base)
            except Exception as e:
                check(fn.__name__ + " が途中で止まった", False, repr(e)[:300])
        browser.close()
    srv.shutdown()
    sys.exit(summary(t0))


if __name__ == "__main__":
    main()

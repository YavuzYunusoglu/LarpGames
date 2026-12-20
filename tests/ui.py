"""Run from repo root with Python Playwright. Set LARP_BROWSER to test another engine."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from os import getenv
from urllib.request import urlopen
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            pass  # sayfa yenilenirken yarıda bırakılan resimler

    def log_message(self, *args):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
Thread(target=server.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:%s/' % server.server_port
lib = 'https://unpkg.com/htm@3.1.1/preact/standalone.module.js'
preact = urlopen(lib, timeout=20).read()
with sync_playwright() as pw:
    engine = getenv('LARP_BROWSER', 'chromium')
    print('Browser', engine)
    browser = getattr(pw, engine).launch()
    page = browser.new_page(service_workers='block', reduced_motion='reduce')
    page.set_default_timeout(9000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda dialog: dialog.accept())
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.route(lib, lambda r: r.fulfill(body=preact, content_type='application/javascript',
                                      headers={'Access-Control-Allow-Origin': '*'}))
    page.goto(url)
    page.wait_for_selector('.game-card')
    def fits(label):
        size = page.evaluate("() => [document.documentElement.scrollWidth, innerWidth]")
        if size[0] > size[1] + 1:
            errors.append((label, size))

    def navigation():
        page.set_viewport_size({'width': 320, 'height': 640})
        cards = page.locator('.game-card')
        assert cards.count() == 17
        for width in (1366, 920, 768, 611, 390, 360, 320):
            page.set_viewport_size({'width': width, 'height': 640})
            fits('home')
        for i in range(cards.count()):
            title = cards.nth(i).locator('b').inner_text()
            cards.nth(i).click()
            dialog = page.get_by_role('dialog', name=title)
            dialog.wait_for()
            assert dialog.evaluate('e => e.scrollWidth <= e.clientWidth+1'), title
            dialog.get_by_role('button', name='Kapat').click()
        page.locator('.filters button').last.click()
        assert cards.count() == 2
        page.locator('.filters button').first.click()
        page.get_by_role('searchbox').fill('dalga boyu')
        assert cards.count() == 1 and cards.first.locator('b').inner_text() == 'Dalga Boyu'
        page.get_by_role('button', name='Odaya katıl').click()
        page.locator('#code').fill('abcd')
        page.locator('.join-form button').click()
        page.locator('#join-name').wait_for()
        fits('join')
        page.goto(url+'#/host')
        page.locator('.choice-card').nth(1).click()
        page.locator('#host-name').fill('Ada')
        fits('host phone')
        page.locator('.choice-card').first.click()
        fits('host desktop')
        page.goto(url+'#/settings')
        page.locator('.preferences').wait_for()
        fits('settings')
        page.goto(url+'#/packs')
        tabs = page.locator('.wraptabs button')
        tabs.first.wait_for()
        for i in range(tabs.count()):
            tabs.nth(i).click()
            fits('pack '+tabs.nth(i).inner_text())
        print('Navigation OK, 17 games,', tabs.count(), 'pack tabs')
        page.goto(url)
        cards.first.wait_for()

    navigation()
    seen = {}
    for _ in range(4):
        page.reload()
        deals = page.evaluate("async () => (await import('./tests/views.js')).deals()")
        for game, cards in deals.items():
            # Tek İpucu / Sahte Ressam ve iki kapışma oyunu ortak havuz kullanır.
            deck = {'fake': 'clue', 'clash': 'quip'}.get(game, game)
            for card in cards:
                assert card and card not in seen.setdefault(deck, set()), (game, card)
                seen[deck].add(card)
    print('Reload OK', len(deals), 'games in', len(seen), 'pools')
    assert len(deals) == 16 and len(seen) == 14
    for width in (320, 390, 768, 1366):
        page.set_viewport_size({'width': width, 'height': 810})
        result = page.evaluate("async () => (await import('./tests/views.js')).check()")
        print(width, result, flush=True)
        errors.extend(result['errors'])
        if result['completed'] != 17:
            errors.append(f"{width} px, tamamlanan oyun {result['completed']}/17")
    page.set_viewport_size({'width': 320, 'height': 640})
    for mode in ('coop', 'takim'):
        page.goto(url+'?test='+mode)
        page.wait_for_selector('.game-card')
        page.evaluate("async mode => (await import('./tests/views.js')).waveTest(mode)", mode)
        if getenv('WAVE_SHOTS'):
            page.screenshot(path='tests/'+mode+'.png')
        print('Wave OK', mode)
    page.goto(url)
    page.wait_for_selector('.game-card')
    page.evaluate("async () => (await import('./tests/views.js')).stockTest()")
    print('Stock controls OK')
    page.goto(url+'?local=1')
    page.wait_for_selector('.game-card')
    page.evaluate("localStorage.setItem('larrp.localNames', JSON.stringify(['Ada','Mert','Can','Ali','Ece','Bora']))")
    page.goto(url + '#/local')
    page.reload()
    games = page.locator('.gp')
    games.first.wait_for()
    for i in range(games.count()):
        games.nth(i).click()
        title = games.nth(i).locator('b').inner_text()
        fits(title+' lobby')
        page.locator('button.primary.big').filter(has_text='başlat').click()
        fits(title+' local')
        page.get_by_text('Oyunu bitir').click()
        games.first.wait_for()
        print('OK', title)
    def tabu_card(start):
        if start:
            page.locator('.gp').filter(has_text='Tabu').click()
            page.locator('button.primary.big').filter(has_text='başlat').click()
        page.locator('.next-up button').click()
        page.locator('.handoff .primary').click()
        if start:
            page.locator('.private button.primary').filter(has_text='Başla').click()
        return page.locator('.tabu-word').inner_text()

    first = tabu_card(True)
    page.locator('.topbar a').click()
    page.locator('.resume').wait_for()
    fits('resume')
    page.reload()
    page.locator('.resume a').click()
    assert tabu_card(False) == first
    page.locator('.topbar a').click()
    page.locator('.resume button').filter(has_text='Yeni oyun').click()
    assert tabu_card(True) != first
    print('Tabu resume / new game OK')
    assert not errors, errors
    browser.close()
server.shutdown()

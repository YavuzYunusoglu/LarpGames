"""Run from repo root with Python Playwright and Chromium installed."""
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
    browser = pw.chromium.launch()
    page = browser.new_page(service_workers='block', reduced_motion='reduce')
    page.set_default_timeout(4500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda dialog: dialog.accept())
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    page.route(lib, lambda r: r.fulfill(body=preact, content_type='application/javascript',
                                      headers={'Access-Control-Allow-Origin': '*'}))
    page.goto(url)
    page.wait_for_selector('.game-card')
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
    page.evaluate("localStorage.setItem('larrp.localNames', JSON.stringify(['Ada','Mert','Can','Ali','Ece','Bora']))")
    page.goto(url + '#/local')
    page.reload()
    games = page.locator('.gp')
    games.first.wait_for()
    for i in range(games.count()):
        games.nth(i).click()
        title = games.nth(i).locator('b').inner_text()
        page.locator('button.primary.big').filter(has_text='başlat').click()
        page.get_by_text('Oyunu bitir').click()
        games.first.wait_for()
        print('OK', title)
    assert not errors, errors
    browser.close()
server.shutdown()

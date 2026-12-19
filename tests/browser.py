"""Smoke-test dist under a subpath and independently decode browser exports in every format."""
import io
import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
import threading
import wave

import numpy as np
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright, expect


def fixture(path, channels=2):
    # A red marker a quarter of the image above an offset spindle.
    for extension in ['png', 'jpg']:
        image = Image.new("RGB", (600, 600), "#eee1b0")
        pen = ImageDraw.Draw(image)
        pen.ellipse((304, 274, 356, 326), fill='black')
        pen.rectangle((300, 120, 360, 180), fill='red')
        image.save(path / ('test.' + extension))
    rate = 44100
    t = np.arange(rate * 8) / rate
    # Delimited tones starting exactly 0.25 s into a selection at 1.125 s.
    gate = (t >= 1.375) & (t < 2.125)
    samples = np.stack([np.sin(2*np.pi*hz*t)*gate*14000 for hz in [440,880][:channels]], axis=1)
    with wave.open(str(path / 'test.wav'), 'wb') as out:
        out.setparams((channels, 2, rate, 0, 'NONE', 'NONE'))
        out.writeframes(samples.astype('<i2').tobytes())


def inspect(path, seconds, frames, channels, reference, height):
    def ffmpeg(*args):
        return subprocess.check_output(['ffmpeg','-v','error','-xerror','-i',path,*args,'-'])
    info = json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',path]))
    video, audio = info['streams']
    assert video['codec_name'] == 'h264' and audio['codec_name'] == 'aac'
    assert (video['width'],video['height'],video['r_frame_rate']) == (1080,height,'30/1')
    assert int(video['nb_frames']) == frames
    assert abs(float(video['duration'])-frames/30) < 0.0001
    assert abs(float(audio['duration'])-seconds) < 0.001
    assert float(audio['start_time']) == float(video['start_time']) == 0
    assert audio['channels'] == channels and audio['sample_rate'] == '48000'
    pcm = np.frombuffer(ffmpeg('-vn','-f','f32le'), dtype='<f4').reshape(-1,channels)
    onset = np.where(np.abs(pcm[:,0]) > 0.1)[0][0]/48000
    assert abs(onset - 0.25) < 0.005, onset
    for channel, frequency in enumerate([440,880][:channels]):
        spectrum = np.fft.rfft(pcm[14400:38400,channel])
        assert np.argmax(abs(spectrum))*2 == frequency
    rgb = np.frombuffer(ffmpeg('-an','-vf',f'scale=216:{height//5}','-pix_fmt','rgb24','-f','rawvideo'),
                        dtype=np.uint8).reshape(-1,height//5,216,3)
    assert len(rgb) == frames
    expected = np.asarray(reference.convert('RGB').resize((216,height//5)), dtype=float)
    assert np.abs(rgb[0]-expected).mean() < 5
    # Every frame should orbit the chosen pivot, including the final frame.
    for i, frame in enumerate(rgb):
        y,x = np.where((frame[:,:,0]>180) & (frame[:,:,1]<80))
        theta = 2*np.pi*i/frames
        assert abs(x.mean()+0.5-(108+9.72+48.6*np.sin(theta))) < 1, i
        assert abs(y.mean()+0.5-(height/10-48.6*np.cos(theta))) < 1, i
    print(f"1080x{height}, {frames} frames checked, {seconds}s AAC, {channels} channels, onset {onset:.6f}s")


def transport(page):
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    field = lambda name: page.get_by_role('textbox', name=name)
    head = page.get_by_role('slider', name='Excerpt playhead')
    position = lambda: float(head.get_attribute('aria-valuenow'))
    def advancing():
        before = position()
        page.wait_for_function('t => Number(document.querySelector(".levels").ariaValueNow) > t + 0.1', arg=before)
        expect(button('Pause')).to_be_visible()

    field('Speed').fill('17')
    button('Play').click()
    advancing()
    source = page.evaluate('starts.length')
    field('Speed').fill('26')
    page.get_by_role('switch').click()
    button('Counterclockwise').click()
    field('Scale').fill('75')
    button('Rotation center').click()
    field('Pivot X').fill('53')
    page.get_by_text('Tap the spindle hole').click()
    for ratio in ['9:16', '1:1', '4:5']:
        page.get_by_label('Aspect ratio').select_option(ratio)
        advancing()
    assert page.evaluate('starts.length') == source
    # A browser interruption must not leave the UI stuck on Pause.
    page.evaluate('audioContext.suspend()')
    expect(button('Play')).to_be_visible()
    for speed in [7, 42, 10]:
        old = position()
        field('Speed').fill(str(speed))
        assert position() == old
        button('Play').click()
        advancing()
        button('Pause').click()
    page.evaluate('audioContext.close()')
    button('Go to start').click()
    button('Play').click()
    advancing()
    field('Duration').fill('6')
    advancing()
    field('Duration').fill('5')
    advancing()
    rect = head.bounding_box()
    x = lambda fraction: rect['x'] + rect['width'] * fraction
    y = rect['y'] + rect['height']/2
    page.mouse.click(x(.4), y)
    advancing()
    assert abs(page.evaluate('starts.at(-1)[1]') - 3.125) < .02
    for active in [True, False]:
        page.mouse.move(x(position()/5), y)
        page.mouse.down()
        page.mouse.move(x(-.01), y, steps=4)
        assert position() == 0
        page.mouse.move(x(.6), y, steps=4)
        assert abs(position()-3) < .015
        page.mouse.up()
        if active:
            advancing()
            start = page.evaluate('starts.at(-1)')
            assert abs(start[1]-4.125) < .02 and abs(start[1]+start[2]-6.125) < .001
            button('Pause').click()
        else:
            expect(button('Play')).to_be_visible()
            assert abs(float(page.locator('.time b').inner_text()[3:])-3) < .02
    head.press('End')
    assert position() == 5
    head.press('Home')
    page.get_by_role('switch').click()
    button('Clockwise').click()
    button('Reset').click()


def touch_transport(phone):
    head = phone.get_by_role('slider', name='Excerpt playhead')
    phone.get_by_label('Speed slider').tap()
    head.tap(position={'x':head.bounding_box()['width']/2, 'y':20})
    assert abs(float(head.get_attribute('aria-valuenow')) - 15) < .15
    phone.locator('.play').tap()
    expect(phone.get_by_role('button', name='Pause', exact=True)).to_be_visible()
    rect = head.bounding_box()
    cdp = phone.context.new_cdp_session(phone)
    scroll = phone.evaluate('scrollY')
    for kind, x, y in [('touchStart', .5, 15), ('touchMove', .25, -50), ('touchEnd', 0, 0)]:
        points = [] if kind == 'touchEnd' else [dict(x=rect['x']+x*rect['width'], y=rect['y']+y)]
        cdp.send('Input.dispatchTouchEvent', dict(type=kind, touchPoints=points))
    expect(phone.get_by_role('button', name='Pause', exact=True)).to_be_visible()
    assert 7.3 < float(head.get_attribute('aria-valuenow')) < 9
    assert phone.evaluate('scrollY') == scroll
    phone.locator('.play').tap()
    phone.get_by_role('button', name='Go to start').tap()


def exercise(browser, url, path):
    errors, requests = [], []
    page = browser.new_page(viewport={'width':1440,'height':900})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: requests.append((r.method,r.url)))
    page.add_init_script("""
        window.starts = []
        window.AudioContext = class extends AudioContext {
            constructor(...args) { super(...args); window.audioContext = this }
            createBufferSource() {
                const node = super.createBufferSource()
                const start = node.start.bind(node)
                node.start = (...args) => { starts.push(args); start(...args) }
                return node
            }
        }
    """)
    page.goto(url)
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    field = lambda name: page.get_by_role('textbox', name=name)
    expect(button('Play')).to_be_visible()
    for w,h in [(320,568),(375,812),(440,956),(768,1024),(932,430),(1280,720),(1440,900)]:
        page.set_viewport_size(dict(width=w,height=h))
        assert page.evaluate('document.body.scrollWidth <= innerWidth')
        box = page.locator('.frame canvas').bounding_box()
        assert box['width'] > 160 and abs(box['width']/box['height']-0.8)<0.001
    button('Expand preview').click()
    button('Exit full preview').click()
    field('Duration').fill('25')
    expect(page.locator('.effective')).to_contain_text('9.6 RPM')
    page.get_by_role('switch').click()
    expect(page.locator('.effective')).to_contain_text('10 RPM')
    page.get_by_role('switch').click()
    for ext in ['jpg','png']:
        page.locator('input[type=file]').first.set_input_files(path / ('test.'+ext))
        expect(page.get_by_text('test.'+ext,exact=True)).to_be_visible()
    wav = page.locator('input[type=file]').last
    wav.set_input_files(dict(name='broken.wav',mimeType='audio/wav', buffer=b'bad'))
    expect(page.get_by_role('alert')).to_contain_text('Invalid WAV')
    button('Dismiss').click()
    wav.set_input_files(path / 'test.wav')
    expect(page.get_by_role('alert')).to_contain_text('exceeds')
    expect(button('Export')).to_be_disabled()
    field('Duration').fill('5')
    field('Start time').fill('1.125')
    transport(page)
    canvas = page.locator('.frame canvas')
    rect = canvas.bounding_box()
    cx, cy = rect['x'] + rect['width']/2, rect['y'] + rect['height']/2
    page.mouse.move(cx,cy)
    page.mouse.down()
    page.mouse.move(cx+rect['width']*0.1,cy,steps=6)
    page.mouse.up()
    assert canvas.evaluate("el => el.getContext('2d').getImageData(686,675,1,1).data[0]") < 10
    button('Center').click()
    field('Scale').fill('50')
    assert canvas.evaluate("el => el.getContext('2d').getImageData(110,675,1,1).data[0]") < 10
    button('Reset').click()
    assert canvas.evaluate("el => el.getContext('2d').getImageData(110,675,1,1).data[0]") > 125
    button('Rotation center').click()
    field('Pivot X').fill('55')
    page.get_by_text('Tap the spindle hole').click()
    page.wait_for_timeout(100)
    button('Play').click()
    page.wait_for_timeout(450)
    button('Pause').click()
    assert 0.25 < float(page.locator('.time b').inner_text()[3:]) < 2
    button('Go to start').click()
    # The paused quarter-turn must put the red marker to the right of the spindle.
    head = page.locator('.levels')
    head.click(position={'x':head.bounding_box()['width']/4, 'y':20})
    assert canvas.evaluate("el => el.getContext('2d').getImageData(832,675,1,1).data[0]") > 200
    assert canvas.evaluate("el => el.getContext('2d').getImageData(832,675,1,1).data[1]") < 50
    button('Go to start').click()
    button('Export').click()
    button('Export MP4').click()
    button('Cancel export').click()
    for ratio, height, seconds, frames, channels in [
        ('4:5',1350,5,150,2), ('1:1',1080,5,150,2), ('9:16',1920,1.275,39,1)
    ]:
        page.get_by_label('Aspect ratio').select_option(ratio)
        assert canvas.evaluate('el => [el.width,el.height]') == [1080,height]
        box = canvas.bounding_box()
        assert abs(box['width']/box['height'] - 1080/height) < .001
        reference = Image.open(io.BytesIO(canvas.screenshot()))
        if channels == 1:
            fixture(path,1)
            wav.set_input_files(path / 'test.wav')
            page.wait_for_timeout(200)
            field('Duration').fill(str(seconds))
        button('Export').click()
        expect(page.locator('dialog')).to_contain_text(f'1080 × {height}')
        button('Export MP4').click()
        link = page.get_by_role('link', name='Download MP4')
        page.locator('dialog a,dialog .error').first.wait_for(timeout=90000)
        assert link.is_visible(), page.locator('dialog').inner_text()
        with page.expect_download() as event:
            link.click()
        file = path / f'{height}.mp4'
        event.value.save_as(file)
        inspect(file, seconds, frames, channels, reference, height)
        button('Close').click()
    assert not errors, errors
    assert all(method=='GET' and (addr.startswith(url) or addr.startswith('blob:' + url.split('maoh/')[0])) for method, addr in requests), requests
    assert not any('test.wav' in addr or 'test.png' in addr for _,addr in requests)
    page.close()
    phone = browser.new_page(viewport={'width':440,'height':956},has_touch=True,is_mobile=True)
    phone.add_init_script('Object.defineProperty(window,"VideoEncoder",{value:undefined})')
    phone.goto(url)
    touch_transport(phone)
    phone.get_by_role('button',name='Rotation center').tap()
    phone.locator('.frame canvas').tap(position={'x':120,'y':178})
    assert float(phone.get_by_label('Pivot X').input_value()) < 50
    phone.get_by_text('Tap the spindle hole').tap()
    phone.get_by_role('button',name='Export',exact=True).tap()
    expect(phone.get_by_role('alert')).to_contain_text('unavailable')
    expect(phone.get_by_role('button',name='Export MP4')).to_be_disabled()
    phone.close()


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


if __name__ == '__main__':
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        path = Path(tmp)
        fixture(path)
        root = path / 'web'
        shutil.copytree('dist',root / 'maoh')
        with ThreadingHTTPServer(('127.0.0.1',0), lambda *args: Quiet(*args,directory=root)) as server:
            threading.Thread(target=server.serve_forever,daemon=True).start()
            browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
            exercise(browser,f'http://127.0.0.1:{server.server_port}/maoh/',path)
            browser.close()
            server.shutdown()
    print('Browser checks passed')

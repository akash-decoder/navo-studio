import os
import sys
import tempfile
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright,expect
from docx import Document
import fitz
with sync_playwright() as pw, tempfile.TemporaryDirectory() as td:
 tmp=Path(td)
 b=pw.chromium.launch(executable_path=os.environ.get('NAVO_CHROME','/tmp/chromium'))
 p=b.new_page(viewport={'width':1260,'height':880})
 p.set_default_timeout(4000)
 errors=[]
 def watch(p):
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda e:print('problem',e.text[:140]) if e.type=='error' else None)
  p.on('dialog',lambda d:d.accept())
 watch(p)
 p.goto(Path('dist/Navo-Studio-0.6.html').absolute().as_uri())
 assert 'Welcome to Navo' in p.inner_text('#editor')
 p.click('#read')
 assert 'brass' not in p.inner_text('#viewer')
 p.click('#write')
 p.locator('.tiptap h1').click()
 p.keyboard.press('End');p.keyboard.type(' today')
 p.click('#source')
 src=p.input_value('#code')
 print(src[:500])
 assert 'today' in src and 'Word' in src and 'Make it yours' in src
 p.click('#write')
 def download(button,action,file):
  p.click(button)
  with p.expect_download() as dl:
   p.click(action)
  dl.value.save_as(tmp/file)
 download('#export','#word','check.docx')
 d=Document(tmp/'check.docx')
 print('DOCX',len(d.paragraphs),len(d.tables))
 assert 'today' in d.paragraphs[0].text and 'Markdown' in d.tables[0].cell(4,0).text
 download('#export','#md','check.md')
 download('summary:first-child >> nth=0','#copy','check.navo')
 assert 'today' in (tmp/'check.md').read_text()
 p.emulate_media(media='print')
 pdf=fitz.open(stream=p.pdf(prefer_css_page_size=True),filetype='pdf')
 print('PDF pages',len(pdf))
 pdftext=' '.join(x.get_text() for x in pdf)
 assert 'today' in pdftext and 'Share your work' in pdftext
 p.emulate_media(media='screen')
 p.set_input_files('#picker',tmp/'check.docx')
 expect(p.locator("#filename")).to_have_text("check.docx")
 assert 'Markdown' in p.inner_text('#editor')
 p.set_input_files('#picker','metrics.navo')
 p.wait_for_selector('#code')
 assert '@section' in p.input_value('#code')
 p.click('#read')
 assert 'Missing predictions' in p.inner_text('#viewer')
 p.set_input_files('#picker',tmp/'check.navo')
 expect(p.locator("#filename")).to_have_text("check.navo")
 assert 'today' in p.inner_text('#editor')
 p.set_viewport_size({'width':390,'height':840})
 p.wait_for_selector('#sidebar',state='hidden')
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 p.click('summary:first-child >> nth=0')
 p.click('#new')
 p.keyboard.press('Control+z')
 assert 'today' not in p.inner_text('#editor')
 print('Standalone checks passed')
 f=tmp/'Weekly notes.navo'
 f.write_text('# Original\n\n## Sections\nHello world')
 def open_app():
  proc=subprocess.Popen([os.environ.get('NAVO_TEST_EXE','/tmp/navodev'),str(f)],stdout=subprocess.PIPE,text=True)
  q=b.new_page();watch(q);q.set_default_timeout(4500)
  q.goto(proc.stdout.readline().strip())
  expect(q.locator("#filename")).to_have_text("Weekly notes.navo")
  return proc,q
 proc,q=open_app()
 try:
  q.click('.tiptap h1');q.keyboard.press('End');q.keyboard.type(' 2026')
  q.keyboard.press('Control+s')
  expect(q.locator("#state")).to_have_text("Saved")
  assert '2026' in f.read_text()
  q.reload();expect(q.locator("#editor")).to_contain_text("2026")
  f.write_text('External edit')
  q.click('#save')
  expect(q.locator("#toast")).to_contain_text("changed")
  assert f.read_text()=='External edit'
  print('Desktop document server checks passed')
 finally:
  proc.terminate();proc.wait()
 b.close()
 assert not errors,errors

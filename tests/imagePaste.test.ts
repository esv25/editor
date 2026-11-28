import { describe, expect, it } from 'vitest';
import { insertBlockBelow } from '../src/features/images/commands';
import { run } from './helpers';
import { isOnlyImageHtml, pastedImageExtension, pastedImageName, prefersImage } from '../src/features/images/paste';

describe('prefersImage', () => {
  it('pastes a picture with no text (screenshot, Snipping Tool)', () => {
    expect(prefersImage({ text: '', html: '', hasImage: true })).toBe(true);
    expect(prefersImage({ text: '  \n', html: '', hasImage: true })).toBe(true);
  });

  it('pastes text when there is no picture', () => {
    expect(prefersImage({ text: 'hei', html: '', hasImage: false })).toBe(false);
    expect(prefersImage({ text: '', html: '', hasImage: false })).toBe(false);
  });

  it('keeps the text when Office adds a picture of it (Excel cells)', () => {
    const html = '<html><body><table><tr><td>1</td><td>2</td></tr></table></body></html>';
    expect(prefersImage({ text: '1\t2', html, hasImage: true })).toBe(false);
    expect(prefersImage({ text: '1\t2', html: '', hasImage: true })).toBe(false);
  });

  it('pastes the picture when the HTML is just that picture ("Kopier bilde")', () => {
    const html = '<html><body>\n<!--StartFragment--><img src="https://example.com/a.png" alt="graf"/><!--EndFragment-->\n</body></html>';
    expect(prefersImage({ text: 'https://example.com/a.png', html, hasImage: true })).toBe(true);
  });
});

describe('isOnlyImageHtml', () => {
  it('accepts one image in wrapping markup', () => {
    expect(isOnlyImageHtml('<meta charset="utf-8"><img src="a.png">')).toBe(true);
    expect(isOnlyImageHtml('<div><p><a href="x"><img src="a.png"></a></p></div>')).toBe(true);
  });

  it('rejects text, several images and no image', () => {
    expect(isOnlyImageHtml('<p>Figur 1: <img src="a.png"></p>')).toBe(false);
    expect(isOnlyImageHtml('<img src="a.png"><img src="b.png">')).toBe(false);
    expect(isOnlyImageHtml('<p>bare tekst</p>')).toBe(false);
    expect(isOnlyImageHtml('')).toBe(false);
  });

  it('skips comments, <style> blocks and &nbsp;', () => {
    expect(isOnlyImageHtml('<!--StartFragment--><img src="a.png"><!--EndFragment-->')).toBe(true);
    expect(isOnlyImageHtml('<style>p { color: red }</style>&nbsp;<IMG SRC="a.png">')).toBe(true);
    expect(isOnlyImageHtml('<!-- <img src="b.png"> --><img src="a.png">')).toBe(true);
  });

  it('rejects markup that stripping tags would splice together', () => {
    expect(isOnlyImageHtml('<sty<style></style>le><img src="a.png">')).toBe(false);
    expect(isOnlyImageHtml('<!<!---->--<img src="a.png">')).toBe(false);
    expect(isOnlyImageHtml('<!-- unclosed <img src="a.png">')).toBe(false);
    expect(isOnlyImageHtml('<style>unclosed <img src="a.png">')).toBe(false);
  });

  it('rejects tags that are not wrapping', () => {
    expect(isOnlyImageHtml('<table><tr><td><img src="a.png"></td></tr></table>')).toBe(false);
    expect(isOnlyImageHtml('<script>x</script><img src="a.png">')).toBe(false);
    expect(isOnlyImageHtml('<img src="a.png"></img>')).toBe(false);
  });
});

describe('pastedImageExtension', () => {
  it('maps the types the editor can show', () => {
    expect(pastedImageExtension('image/png')).toBe('png');
    expect(pastedImageExtension('image/jpeg')).toBe('jpg');
    expect(pastedImageExtension('image/svg+xml')).toBe('svg');
    expect(pastedImageExtension('IMAGE/PNG')).toBe('png');
  });

  it('rejects other types', () => {
    expect(pastedImageExtension('image/tiff')).toBeNull();
    expect(pastedImageExtension('text/plain')).toBeNull();
    expect(pastedImageExtension('')).toBeNull();
  });
});

describe('pastedImageName', () => {
  it('calls clipboard pictures "bilde"', () => {
    expect(pastedImageName('image.png')).toBe('bilde');
    expect(pastedImageName('')).toBe('bilde');
    expect(pastedImageName(undefined)).toBe('bilde');
    expect(pastedImageName('blob')).toBe('bilde');
  });

  it("keeps a copied file's own name", () => {
    expect(pastedImageName('Lenket liste.png')).toBe('Lenket liste');
    expect(pastedImageName('graf.v2.jpg')).toBe('graf.v2');
  });

  it('drops characters Windows does not allow', () => {
    expect(pastedImageName('a:b*c?.png')).toBe('abc');
    expect(pastedImageName('???.png')).toBe('bilde');
  });
});

describe('insertBlockBelow', () => {
  const md = '![](figurer/bilde.png)';

  it('puts the picture on an empty line and the cursor on a new line below', () => {
    expect(run(insertBlockBelow(md), 'Tekst\n|\nMer')).toBe(`Tekst\n${md}\n|\nMer`);
  });

  it('adds the picture after a line with text', () => {
    expect(run(insertBlockBelow(md), 'Te|kst')).toBe(`Tekst\n${md}\n|`);
  });

  it('uses an empty line that is already below', () => {
    expect(run(insertBlockBelow(md), 'Tekst|\n\nMer')).toBe(`Tekst\n${md}\n|\nMer`);
  });

  it('stacks several pictures', () => {
    const once = run(insertBlockBelow(md), 'Tekst|');
    expect(run(insertBlockBelow(md), once)).toBe(`Tekst\n${md}\n${md}\n|`);
  });
});

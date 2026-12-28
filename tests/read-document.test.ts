import assert from "node:assert/strict";
import { test } from "node:test";
import en from "../lib/i18n/en.json" with { type: "json" };
import { strToU8, zipSync } from "fflate";
import { MAX_IDEA_LENGTH, readDocument, readDocx, shorten, tidy } from "../lib/read-document.ts";

const docx = (body: string) =>
  zipSync({ "word/document.xml": strToU8(`<w:document><w:body>${body}</w:body></w:document>`) });
const upload = (name: string, content: BlobPart) => readDocument(new File([content], name), en.home.upload);

test("a Word document becomes plain text, without deleted words", async () => {
  const text = await readDocx(docx(
    '<w:p><w:r><w:t>Water &amp; food</w:t></w:r><w:r><w:tab/><w:t xml:space="preserve"> in Kenya&#8217;s north</w:t></w:r></w:p>' +
    "<w:p><w:del><w:r><w:delText>Old idea</w:delText></w:r></w:del><w:r><w:t>Second line</w:t></w:r></w:p>",
  ));
  assert.equal(tidy(text), "Water & food in Kenya’s north\nSecond line");
  assert.equal(tidy("Ken\0ya"), "Kenya");
});

test("text files are read and tidied", async () => {
  assert.deepEqual(await upload("Idea.TXT", "  Rain tanks \r\n\r\n\r\n\r\nin   Kenya \n"), {
    ok: true, text: "Rain tanks\n\nin Kenya", shortened: false,
  });
});

test("long documents are cut at the end of a word", async () => {
  const result = await upload("long.md", "water ".repeat(2000));
  assert.ok(result.ok && result.shortened);
  assert.ok(result.text.length <= MAX_IDEA_LENGTH && result.text.endsWith("water"));
  assert.deepEqual(shorten("one two", 5), { text: "one", shortened: true });
  assert.deepEqual(shorten("one two", 3), { text: "one", shortened: true });
  assert.deepEqual(shorten("abcdef", 3), { text: "abc", shortened: true });
});

test("files that can't be used get a clear reason", async () => {
  const reason = async (name: string, content: BlobPart) => {
    const result = await upload(name, content);
    return result.ok ? "" : result.message;
  };
  assert.match(await reason("photo.png", "x"), /Choose a PDF/);
  assert.match(await reason("constructor", "x"), /Choose a PDF/);
  assert.match(await reason("empty.txt", " \n "), /couldn’t find any text/);
  assert.match(await reason("broken.docx", "not a zip"), /couldn’t open/);
  assert.match(await reason("other.docx", zipSync({ "a.txt": strToU8("hi") }) as BlobPart), /couldn’t open/);
  assert.match(await reason("huge.pdf", new Uint8Array(10 * 1024 * 1024 + 1)), /over 10 MB/);
});

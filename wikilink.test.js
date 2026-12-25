'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');

const text = require('./index');

test('wiki links preserve paths, Chinese fragments, labels and escaped characters', async () => {
	const html = await text.about('<p>[[A &amp; B/龙#水|属性]]</p>');
	assert.equal(html, '<p><a href="https://en.wikipedia.org/wiki/A_%26_B/%E9%BE%99#.E6.B0.B4">属性</a></p>');
});

test('links are only created in visible text outside code and existing anchors', async () => {
	const html = '<code>[[龙]]</code><a href="/[[龙]]">[[龙]]</a>';
	assert.equal(await text.about(html), html);
	assert.equal(await text.about('[[A|&lt;img&gt;]]'), '<a href="https://en.wikipedia.org/wiki/A">&lt;img&gt;</a>');
});

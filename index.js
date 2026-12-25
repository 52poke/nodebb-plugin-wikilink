'use strict';

const { parseFragment, serialize, defaultTreeAdapter: tree, html } = require('parse5');

let prefix = 'https://en.wikipedia.org/wiki/';

function parsePrefix(value) {
	const url = new URL(value);
	if (!['https:', 'http:'].includes(url.protocol)) {
		throw new Error('[[error:invalid-url]]');
	}
	return url.href;
}

exports.init = async ({ router }) => {
	const routes = nodebb.require('./src/routes/helpers');
	const meta = nodebb.require('./src/meta');
	const settings = await meta.settings.get('wikilink');
	if (settings.prefix) {
		prefix = parsePrefix(settings.prefix);
	}
	routes.setupAdminPageRoute(router, '/admin/plugins/wikilink', [], (req, res) => {
		res.render('admin/plugins/wikilink', { prefix });
	});
	nodebb.require('./src/socket.io/admin').plugins.wikilink = async (socket, data) => {
		const value = parsePrefix(data.prefix);
		await meta.settings.set('wikilink', { prefix: value });
		prefix = value;
	};
};

exports.admin = async (header) => {
	header.plugins.push({ route: '/plugins/wikilink', icon: 'fa-wikipedia-w', name: 'Wiki Link' });
	return header;
};

function wikiLink(title, label = title) {
	const [article, fragment] = title.split('#');
	const path = article.replaceAll(' ', '_').split('/').map(encodeURIComponent).join('/');
	const anchor = fragment ? '#' + encodeURIComponent(fragment).replaceAll('%', '.') : '';
	const anchorNode = tree.createElement('a', html.NS.HTML, [{ name: 'href', value: prefix + path + anchor }]);
	tree.insertText(anchorNode, label);
	return anchorNode;
}

function link(source) {
	if (!source?.includes('[[')) {
		return source;
	}
	const fragment = parseFragment(source);
	function visit(node) {
		if (['a', 'code', 'pre', 'script', 'style'].includes(node.tagName)) {
			return;
		}
		node.childNodes = node.childNodes.flatMap((child) => {
			if (child.childNodes) {
				visit(child);
			}
			if (child.nodeName !== '#text' || !child.value.includes('[[')) {
				return child;
			}
			const pattern = /\[\[([^\[\]|\n]{1,200})(?:\|([^\[\]|\n]{1,200}))?\]\]/g;
			const parts = [];
			let offset = 0;
			for (const match of child.value.matchAll(pattern)) {
				parts.push(tree.createTextNode(child.value.slice(offset, match.index)), wikiLink(match[1], match[2]));
				offset = match.index + match[0].length;
			}
			parts.push(tree.createTextNode(child.value.slice(offset)));
			return parts;
		});
	}
	visit(fragment);
	return serialize(fragment);
}

exports.post = async (data) => {
	if (data?.postData && data.type !== 'plaintext') {
		data.postData.content = link(data.postData.content);
	}
	return data;
};
exports.signature = async (data) => {
	if (data?.userData) {
		data.userData.signature = link(data.userData.signature);
	}
	return data;
};
exports.about = async html => link(html);

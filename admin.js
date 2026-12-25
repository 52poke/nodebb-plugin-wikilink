'use strict';

define('admin/plugins/wikilink', ['alerts'], function (alerts) {
	return {
		init() {
			$('.wiki-admin form').on('submit', async function (event) {
				event.preventDefault();
				const data = Object.fromEntries(new FormData(this));
				try {
					await socket.emit('admin.plugins.wikilink', data);
					ajaxify.refresh();
				} catch (err) {
					alerts.error(err);
				}
			});
		},
	};
});

// One bundle, two entrances: the public site, and the site editor at /#/admin and the CRM at /#/crm on the same host.
// Only the part that is needed is loaded, so the admin styles never touch the site.
const wantsAdmin = () => /^#\/?admin/i.test(window.location.hash);
const wantsCrm = () => /^#\/?crm/i.test(window.location.hash);
window.addEventListener('hashchange', () => window.location.reload());
if (wantsCrm()) import('./crm-boot');
else if (wantsAdmin()) import('./admin-boot');
else import('./site-boot');

import { requestExpandedMode } from '@devvit/web/client';

document.getElementById('leap')?.addEventListener('click', (e) => requestExpandedMode(e, 'game'));

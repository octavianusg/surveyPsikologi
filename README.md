# CPQ-SF survey

Indonesian reflective survey on communication among married couples from different ethnic backgrounds. All 11 questions, music, illustrations, consent, review, and background submission are included.

## Deploy on Vercel

Use Add New → Project, select this repository, keep the root directory at the repository root, and deploy. The framework preset is Other. The public directory contains the complete front end. The Node.js function in api/submit.js validates and sends answers to the configured Google Apps Script. No build command, API keys or additional environment variables are needed.

Use the HTTPS domain Vercel assigns (or a custom domain) at its root. The existing private research spreadsheet remains the destination for both preview and production deployments. A real submission writes research data. Verify with a labeled fictional submission before recruitment and exclude it from analysis.

To change the spreadsheet destination, deploy the receiver at public/peneliti/Code.gs.txt from the new spreadsheet, change the collector URL in api/submit.js, and redeploy. The receipt is shown only after the server sees confirmation from Google.

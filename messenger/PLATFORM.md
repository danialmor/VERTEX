# Messenger — platform III

The official entry point is `/VERTEX/messenger/`. The selected engine is the independent [Fluxer fork](https://github.com/danialmor/fluxer); legacy Mattermost source is retained and is not launched by this page.

The GitHub Pages page is an interactive, in-memory illustrative workspace, not a Fluxer client or messaging service. No messages are persisted or transmitted. It uses the shared brand, auth and translation hooks. Set `runtime.json` `server_url` to the verified HTTPS address of an independently deployed Fluxer instance to expose the live launch link. It never forwards VERTEX session credentials. Unified SSO and tenant authorization must be implemented and tested before production. No server is currently configured.

Deployment instructions: https://github.com/danialmor/fluxer/blob/main/vertex/README.md

## Workspace preview UI
Compact workspace rail, searchable channel list, member panel, sample conversation and attachment, shared light/dark theme, and in-memory composer. Call and attachment controls remain disabled. This is not the original Fluxer client.

## Color system
Messenger uses soft navy surfaces in dark mode (including when the ecosystem selects a pure-black theme). Workspace and channel accents are centralized in `messenger-colors.css`; inline SVG icons use single-color outlines. Light mode remains available. No external icon assets are required.

## Feature simulator
The Feature simulator button opens interactive local demonstrations of calls, file transfer, fixed AI and translation examples, MSP-BI metrics, approvals, scheduled messages, whiteboard, illustrative massing, stickers and security settings. These do not call external services, access cameras or microphones, upload files, persist records or enforce permissions. The deployment checklist distinguishes the prepared source from the unconnected server.

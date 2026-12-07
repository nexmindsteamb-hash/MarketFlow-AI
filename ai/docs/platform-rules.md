# Platform Rules

The values below are used by `src/config/platformRules.js`.

| Platform | Max characters | Hashtags (project rule) | Recommended caption length | Notes |
| --- | --- | --- | --- | --- |
| Instagram | 2,200 | 3-5 | 150 | Line break counts as 2 |
| Facebook | 5,000 | 1-3 | 250 | |
| LinkedIn | 3,000 | 3-5 | 600 | URL counts as 24 |
| X | 280 | 1-2 | 240 | URL counts as 23, emoji as 2; paid plans allow longer posts |

## Sources and status
- Character limits: Buffer developer guide (https://developers.buffer.com/guides/character-limits.md), checked 20 Nov 2026. This is a scheduling tool's documentation, not the platforms' own pages.
- TODO: confirm each limit on the platform's official help page and with Sumana (which platforms are supported).
- Hashtag counts and recommended lengths are project rules for AI output, not official limits. No official hashtag maximum has been confirmed.

## How the module uses them
After Gemini answers, `validators/outputSchema.js` enforces these rules in code: it trims hashtags to the maximum, drops hashtags if caption plus hashtags would be too long, and shortens an over-long caption with a warning.

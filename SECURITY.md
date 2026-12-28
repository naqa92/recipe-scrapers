# Security

Report a vulnerability through [GitHub private reporting](https://github.com/naqa92/recipe-scrapers/security/advisories/new), never in a public issue.

This package parses untrusted HTML. It runs no script of the page and makes no request except the one `readRecipe` sends to the URL it is given: restrict that URL yourself (SSRF) and cap the size of the page before parsing it.

# TaskFence Ai Third-Party and Media Notices

> **Status:** Release-review record, not legal advice
> **Last reviewed:** July 20, 2026

TaskFence Ai is licensed under the [Apache License 2.0](LICENSE). This file
records the direct software packages, external services, and project media that
must be reviewed before public release or hackathon submission.

## Direct runtime packages

The installed package metadata reports the following direct runtime
dependencies under the MIT License:

| Package | Pinned version | Project |
| --- | ---: | --- |
| `@modelcontextprotocol/sdk` | 1.29.0 | [Model Context Protocol](https://modelcontextprotocol.io) |
| `@openai/agents` | 0.13.5 | [OpenAI Agents SDK](https://openai.github.io/openai-agents-js/) |
| `stripe` | 20.4.0 | [Stripe Node.js](https://github.com/stripe/stripe-node) |
| `zod` | 4.4.3 | [Zod](https://zod.dev) |
| `next` | 16.2.10 | [Next.js](https://nextjs.org) |
| `react` | 19.2.7 | [React](https://react.dev/) |
| `react-dom` | 19.2.7 | [React](https://react.dev/) |
| `jose` | 6.2.3 | [`jose`](https://github.com/panva/jose) |

Transitive dependencies remain governed by their own notices and licenses. A
final release should regenerate a complete dependency-license report from the
locked install and preserve any notices required by those licenses.

## External services and marks

TaskFence integrates with or is delivered through OpenAI, Stripe, Vercel,
Cloudflare, Hostinger, n8n, Gmail, GitHub, and Devpost. Their names identify
interoperability and service provenance only. No endorsement, partnership, or
certification by those organizations is claimed.

Each integration remains subject to the applicable account terms, API terms,
usage policies, and branding rules. Stripe is used in test mode only.

## Project images and videos

The TaskFence hero, campaign images, task thumbnails, Clara reference imagery,
and silent state-video masters were created or generated specifically for
John's TaskFence project during the build process. The browser proxies are
transformations of those source masters and do not add third-party audio.

Before submission, John should retain the generation records available to him
and confirm that:

- he has the right to use and publish every image and video,
- no generated asset unintentionally reproduces a protected character, person,
  logo, or other third-party work,
- any visible provider names or marks are necessary factual references,
- the public video and screenshots contain no private credentials or personal data.

## Music exclusion

The untracked file under `media/music/` is intentionally excluded from the
repository and submission evidence. Do not add it to Git, the website, or the
demonstration video until its authorship, license, and hackathon-use rights are
documented. The official rules prohibit unlicensed copyrighted music.

## Release checklist

- [ ] Confirm every direct and transitive software license.
- [ ] Preserve required copyright and license notices.
- [ ] Confirm media-generation and publication rights.
- [ ] Confirm music rights or omit music.
- [ ] Review screenshots and video for private or personal information.
- [ ] Review third-party names and marks for accurate nominative use.
- [ ] Confirm API and service use complies with current terms.

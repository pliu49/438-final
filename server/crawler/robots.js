// A minimal robots.txt check: reads the rules for "*" and for our own user agent,
// and refuses a path that a Disallow line covers (unless a longer Allow line covers it too).
// If a site has no robots.txt, everything is allowed.
export async function isAllowedByRobots(url, userAgent) {
  const { origin, pathname, search } = new URL(url);
  let text;
  try {
    const response = await fetch(`${origin}/robots.txt`, { headers: { 'User-Agent': userAgent } });
    if (!response.ok) return true;
    text = await response.text();
  } catch {
    return true; // robots.txt unreachable: the feed request itself will report the real problem
  }

  const ourAgent = userAgent.split('/')[0].toLowerCase();
  const rules = [];
  let groupApplies = false;
  let lastWasAgent = false;
  for (const rawLine of text.split('\n')) {
    const line = rawLine.split('#')[0].trim();
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const field = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (field === 'user-agent') {
      const agent = value.toLowerCase();
      const matches = agent === '*' || ourAgent.includes(agent);
      groupApplies = lastWasAgent ? groupApplies || matches : matches;
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (groupApplies && (field === 'allow' || field === 'disallow') && value) {
      rules.push({ allow: field === 'allow', path: value.replace(/\*$/, '') });
    }
  }

  const target = `${pathname}${search}`;
  const longest = rules
    .filter((rule) => target.startsWith(rule.path))
    .sort((a, b) => b.path.length - a.path.length)[0];
  return !longest || longest.allow;
}

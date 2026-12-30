import fs from 'node:fs';
const token = process.env.GITHUB_TOKEN;
if (!token) { console.log('No GITHUB_TOKEN, skipping.'); process.exit(0); }
const { username } = JSON.parse(fs.readFileSync('profile/config.json'));
async function gql(query, variables) {
  const r = await fetch('https://api.github.com/graphql', { method: 'POST',
    headers: { Authorization: `bearer ${token}` }, body: JSON.stringify({ query, variables }) });
  const j = await r.json();
  if (!r.ok || j.errors) throw new Error(JSON.stringify(j));
  return j.data;
}
const { user } = await gql(`query($login:String!){ user(login:$login){
  createdAt followers{totalCount} pullRequests{totalCount} issues{totalCount}
  contributionsCollection{ contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount }}}}
  repositories(first:100, ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC){ totalCount nodes{
    stargazerCount languages(first:10){ edges{ size node{ name }}}}}}}`, { login: username });
// commits across all years
let commits = 0;
for (let y = new Date(user.createdAt).getUTCFullYear(); y <= new Date().getUTCFullYear(); y++) {
  const d = await gql(`query($login:String!,$from:DateTime!,$to:DateTime!){ user(login:$login){
    contributionsCollection(from:$from,to:$to){ totalCommitContributions }}}`,
    { login: username, from: `${y}-01-01T00:00:00Z`, to: `${y}-12-31T23:59:59Z` });
  commits += d.user.contributionsCollection.totalCommitContributions;
}
const languages = {};
let stars = 0;
for (const repo of user.repositories.nodes) {
  stars += repo.stargazerCount;
  for (const e of repo.languages.edges) languages[e.node.name] = (languages[e.node.name] || 0) + e.size;
}
const cal = user.contributionsCollection.contributionCalendar;
fs.mkdirSync('profile/data', { recursive: true });
fs.writeFileSync('profile/data/github.json', JSON.stringify({
  commits, stars, languages, prs: user.pullRequests.totalCount, issues: user.issues.totalCount,
  repos: user.repositories.totalCount, followers: user.followers.totalCount,
  total: cal.totalContributions,
  days: cal.weeks.flatMap(w => w.contributionDays.map(d => [d.date, d.contributionCount]))
}));
console.log('Saved profile/data/github.json');

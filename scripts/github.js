/* ─────────────────────────────────────────────────────────
   Recent GitHub contributions (commits + pull requests)
   Reads the public GitHub API straight from the browser.
   Falls back to the static entries already in the markup.
   ───────────────────────────────────────────────────────── */

const GH_USER = "nexverse404";
const PROFILE_REPO = "nexverse404/nexverse404";
const CACHE_KEY = "nx4:contribs:v1";
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

const listEl = document.getElementById("contributions");

/* ── helpers ── */

function timeAgo(iso) {
	const then = new Date(iso).getTime();
	if (Number.isNaN(then)) return "";
	const secs = Math.max(0, (Date.now() - then) / 1000);
	const steps = [
		[60, "s"],
		[60, "m"],
		[24, "h"],
		[7, "d"],
		[4.35, "w"],
		[12, "mo"],
	];
	let value = Math.round(secs);
	let unit = "s";

	for (const [limit, label] of steps) {
		unit = label;
		if (value < limit) break;
		value = Math.floor(value / limit);
	}

	if (unit === "s" && value < 45) return "just now";
	return `${value}${unit} ago`;
}

async function getJSON(url) {
	const res = await fetch(url, {
		headers: { Accept: "application/vnd.github+json" },
	});
	if (!res.ok) throw new Error(`GitHub ${res.status}`);
	return res.json();
}

function commitToItem(repo, commit) {
	return {
		kind: "commit",
		title: commit.commit.message.split("\n")[0].trim(),
		repo,
		ref: commit.sha.slice(0, 7),
		url: commit.html_url,
		date: commit.commit.author?.date ?? commit.commit.committer?.date,
	};
}

/* ── sources ── */

async function pullRequests() {
	const q = encodeURIComponent(`author:${GH_USER} type:pr`);
	const data = await getJSON(
		`https://api.github.com/search/issues?q=${q}&sort=created&order=desc&per_page=5`
	);
	return (data.items ?? []).map((pr) => ({
		kind: "pr",
		title: pr.title,
		repo: pr.repository_url.split("/repos/")[1] ?? GH_USER,
		ref: `#${pr.number}`,
		url: pr.html_url,
		date: pr.created_at,
	}));
}

async function profileCommits() {
	const data = await getJSON(
		`https://api.github.com/repos/${PROFILE_REPO}/commits?per_page=5`
	);
	return (Array.isArray(data) ? data : []).map((c) => commitToItem(PROFILE_REPO, c));
}

async function pushedRepoCommits() {
	const events = await getJSON(
		`https://api.github.com/users/${GH_USER}/events/public?per_page=30`
	);
	const repos = [
		...new Set(
			(Array.isArray(events) ? events : [])
				.filter((e) => e.type === "PushEvent")
				.map((e) => e.repo?.name)
				.filter((r) => r && r !== PROFILE_REPO)
		),
	].slice(0, 2);

	const batches = await Promise.allSettled(
		repos.map((repo) =>
			getJSON(
				`https://api.github.com/repos/${repo}/commits?author=${GH_USER}&per_page=3`
			).then((cs) =>
				(Array.isArray(cs) ? cs : []).map((c) => commitToItem(repo, c))
			)
		)
	);

	return batches.flatMap((b) => (b.status === "fulfilled" ? b.value : []));
}

/* ── render ── */

function render(items) {
	if (!items.length || !listEl) return;

	const fragment = document.createDocumentFragment();

	for (const item of items) {
		const li = document.createElement("li");
		li.className = "contrib";

		const kind = document.createElement("span");
		kind.className = `kind kind-${item.kind}`;
		kind.textContent = item.kind === "pr" ? "PR" : "commit";

		const body = document.createElement("div");
		body.className = "contrib-body";

		const title = document.createElement("a");
		title.className = "contrib-title";
		title.href = item.url;
		title.target = "_blank";
		title.rel = "noopener noreferrer";
		title.textContent = item.title || "(no message)";

		const meta = document.createElement("span");
		meta.className = "contrib-meta";

		const repo = document.createElement("span");
		repo.className = "repo";
		repo.textContent = item.repo;

		const ref = document.createElement("span");
		ref.className = "sha";
		ref.textContent = item.ref;

		const when = document.createElement("span");
		when.className = "when";
		when.textContent = timeAgo(item.date);

		meta.append(repo, ref, when);
		body.append(title, meta);
		li.append(kind, body);
		fragment.append(li);
	}

	listEl.replaceChildren(fragment);
}

/* keep the static fallback timestamps honest */
function refreshStaticTimes() {
	document.querySelectorAll(".contrib[data-date]").forEach((li) => {
		const when = li.querySelector(".when");
		if (when) when.textContent = timeAgo(li.dataset.date);
	});
}

/* ── orchestration ── */

function readCache() {
	try {
		const raw = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
		if (!raw || Date.now() - raw.at > CACHE_TTL) return null;
		return raw.items;
	} catch {
		return null;
	}
}

function writeCache(items) {
	try {
		localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), items }));
	} catch {
		/* storage full / blocked — ignore */
	}
}

async function load() {
	const cached = readCache();
	if (cached) {
		render(cached.slice(0, 3));
		return;
	}

	const batches = await Promise.allSettled([
		pullRequests(),
		profileCommits(),
		pushedRepoCommits(),
	]);

	const seen = new Set();
	const items = batches
		.flatMap((b) => (b.status === "fulfilled" ? b.value : []))
		.filter((item) => {
			if (!item.url || seen.has(item.url)) return false;
			seen.add(item.url);
			return true;
		})
		.sort((a, b) => new Date(b.date) - new Date(a.date))
		.slice(0, 3);

	if (!items.length) return; // keep the static fallbacks in the HTML

	render(items);
	writeCache(items);
}

refreshStaticTimes();
load();

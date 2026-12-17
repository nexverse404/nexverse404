/* ─────────────────────────────────────────────────────────────
   The stray cat that owns the page.

   On load it brings the cards in, naps for 1 min, then takes
   everything back in its basket, writes "Go Home...?" and flies
   off.  ?cat=0 disables it, ?cat=fast previews it in 5 s.
   ───────────────────────────────────────────────────────────── */

(() => {
	"use strict";

	const params = new URLSearchParams(location.search);
	if (params.get("cat") === "0") return;

	const FAST = params.get("cat") === "fast";
	const NAP_MS = FAST ? 5000 : 60000;

	const wait = (ms) => new Promise((r) => setTimeout(r, ms));
	const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;

	let root = null;
	let cat = null;
	let say = null;
	let zzz = null;
	let veil = null;
	let plane = null;
	let writeBox = null;

	/* ── art ─────────────────────────────────────────────── */

	const CAT_SVG = `
		<svg viewBox="0 0 240 212" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
			<g class="cy-tail">
				<path d="M50 172C22 174 10 150 24 132" fill="none" stroke="#4e6678" stroke-width="11" stroke-linecap="round"/>
			</g>

			<g class="cy-paws">
				<ellipse cx="80" cy="119" rx="14" ry="10" fill="#ffffff" stroke="#4e6678" stroke-width="5"/>
				<ellipse cx="160" cy="119" rx="14" ry="10" fill="#ffffff" stroke="#4e6678" stroke-width="5"/>
			</g>

			<path d="M88 46 84 12l32 22z" fill="#ffffff" stroke="#4e6678" stroke-width="5" stroke-linejoin="round"/>
			<path d="M152 46 156 12l-32 22z" fill="#ffffff" stroke="#4e6678" stroke-width="5" stroke-linejoin="round"/>
			<path d="M93 42 91 23l18 13z" fill="#e8d3d9"/>
			<path d="M147 42 149 23l-18 13z" fill="#e8d3d9"/>
			<circle cx="120" cy="76" r="39" fill="#ffffff" stroke="#4e6678" stroke-width="5"/>

			<g class="cy-eyes-open">
				<ellipse cx="105" cy="78" rx="6" ry="7.2" fill="#4e6678"/>
				<ellipse cx="135" cy="78" rx="6" ry="7.2" fill="#4e6678"/>
				<circle cx="107" cy="75.5" r="1.9" fill="#ffffff"/>
				<circle cx="137" cy="75.5" r="1.9" fill="#ffffff"/>
			</g>
			<g class="cy-eyes-shut">
				<path d="M99 79h12M129 79h12" fill="none" stroke="#4e6678" stroke-width="4.6" stroke-linecap="round"/>
			</g>

			<path d="M120 86l-4.5 4.5h9z" fill="#4e6678"/>
			<path class="cy-mouth-neutral" d="M113 96h14" fill="none" stroke="#4e6678" stroke-width="3.4" stroke-linecap="round"/>
			<path class="cy-mouth-smile" d="M110 92c3 7 17 7 20 0" fill="none" stroke="#4e6678" stroke-width="3.8" stroke-linecap="round"/>

			<path d="M86 88 60 82M86 96 62 100M154 88 180 82M154 96 178 100"
				fill="none" stroke="#4e6678" stroke-width="3" stroke-linecap="round" opacity=".7"/>

			<g class="cy-basket">
				<path data-basket="1" d="M48 124h144l-12 66H60z" fill="#c99055" stroke="#7a4a1e" stroke-width="5" stroke-linejoin="round"/>
				<path d="M46 150h148M58 172h124" stroke="#7a4a1e" stroke-width="3.4" opacity=".5"/>
				<path d="M120 124v66M96 124l-6 58M144 124l6 58" stroke="#7a4a1e" stroke-width="3" opacity=".32"/>
				<path d="M40 123h160" stroke="#7a4a1e" stroke-width="9" stroke-linecap="round"/>
			</g>
		</svg>`;

	const PLANE_SVG = `
		<svg viewBox="0 0 240 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
			<path d="M8 78C58 60 120 44 176 34l52-10-18 26 22 20-52-6C120 76 58 84 8 90z"
				fill="#ffffff" stroke="#4e6678" stroke-width="5" stroke-linejoin="round"/>
			<path d="M96 62 74 20l40 16z" fill="#e8f1fa" stroke="#4e6678" stroke-width="4.5" stroke-linejoin="round"/>
			<path d="M96 62 78 104l40-14z" fill="#e8f1fa" stroke="#4e6678" stroke-width="4.5" stroke-linejoin="round"/>
			<circle cx="196" cy="56" r="7" fill="#9fc3e0" stroke="#4e6678" stroke-width="4"/>
			<path d="M40 96h56" stroke="#c9dcea" stroke-width="5" stroke-linecap="round" stroke-dasharray="10 12"/>
		</svg>`;

	/* ── mount ───────────────────────────────────────────── */

	function mount() {
		root = document.createElement("div");
		root.className = "stray";
		root.setAttribute("aria-hidden", "true");
		root.innerHTML = `
			<div class="stray-veil"></div>
			<div class="stray-cat">
				${CAT_SVG}
				<div class="stray-zzz"><i>z</i><i>z</i><i>z</i></div>
				<div class="stray-say">heiya!</div>
			</div>
			<div class="stray-plane">${PLANE_SVG}</div>
			<div class="stray-write"><p class="stray-line"><span class="stray-text"></span><span class="stray-caret"></span></p></div>`;
		document.body.appendChild(root);

		cat = root.querySelector(".stray-cat");
		zzz = root.querySelector(".stray-zzz");
		say = root.querySelector(".stray-say");
		plane = root.querySelector(".stray-plane");
		veil = root.querySelector(".stray-veil");
		writeBox = root.querySelector(".stray-write");
		root.classList.add("is-live");
	}

	/* ── the "heiya" ─────────────────────────────────────── */

	function sayHeiya() {
		try {
			if (!("speechSynthesis" in window)) return;
			const u = new SpeechSynthesisUtterance("heiya");
			u.pitch = 2;
			u.rate = 1.2;
			u.volume = 1;
			const v = (speechSynthesis.getVoices() || []).find((x) => /^en/i.test(x.lang));
			if (v) u.voice = v;
			speechSynthesis.cancel();
			speechSynthesis.speak(u);
		} catch (e) {
			/* no voice, no problem */
		}
	}

	/* ── acts ────────────────────────────────────────────── */

	/* one card, thrown out of the basket and into place --------------- */

	function tossOut(card, bx, by, i) {
		const r = card.getBoundingClientRect();
		if (!r.width) {
			card.style.opacity = "";
			return;
		}
		const dx = bx - (r.left + r.width / 2);
		const dy = by - (r.top + r.height / 2);
		const spin = rnd(-17, 17);
		const at = (px, py, sc, rot) =>
			`translate(${(dx * px).toFixed(1)}px, ${(dy * py - (1 - px) * 34).toFixed(1)}px) scale(${sc}) rotate(${rot.toFixed(1)}deg)`;

		// the cat lurches with every throw
		cat.classList.remove("is-tossing");
		void cat.offsetWidth;
		cat.classList.add("is-tossing");

		const frames = [
			{ transform: at(1, 1, 0.05, spin), opacity: 0, offset: 0 },
			{ transform: at(0.66, 0.66, 0.36, spin * 0.78), opacity: 1, offset: 0.28 },
			{ transform: at(0.16, 0.16, 1.035, spin * 0.18), opacity: 1, offset: 0.72 },
			{ transform: at(0.03, 0.03, 0.985, 0), opacity: 1, offset: 0.89 },
			{ transform: "none", opacity: 1, offset: 1 },
		];

		if (typeof card.animate !== "function") {
			card.style.transition = "opacity .4s ease, transform .6s cubic-bezier(.2,.9,.25,1.06)";
			setTimeout(() => {
				card.style.opacity = "1";
				card.style.transform = "none";
				setTimeout(() => {
					card.style.opacity = "";
					card.style.transform = "";
					card.style.transition = "";
				}, 700);
			}, i * 210);
			return;
		}

		const anim = card.animate(frames, {
			duration: 780,
			delay: i * 210,
			easing: "cubic-bezier(.18,.86,.3,1)",
			fill: "both",
		});
		const done = () => {
			anim.onfinish = null;
			anim.cancel();
			card.style.opacity = "";
			card.style.transform = "";
			card.style.transition = "";
			card.style.transformOrigin = "";
		};
		anim.onfinish = done;
	}

	async function intro() {
		const cards = [...document.querySelectorAll(".card")];
		// hold them at the basket from the very first frame, so nothing flashes
		cards.forEach((c) => {
			c.style.opacity = "0";
			c.style.transformOrigin = "center";
		});
		document.documentElement.classList.remove("cat-armed");

		root.classList.add("is-on");
		cat.classList.add("is-walking");

		// the cat trundles in with the whole page in its basket
		await wait(1000);
		cat.classList.remove("is-walking");
		cat.classList.add("is-sitting");
		await wait(220);

		const basket = cat.querySelector("[data-basket]");
		const br = basket.getBoundingClientRect();
		const bx = br.left + br.width / 2;
		const by = br.top + br.height / 2;

		// then it throws every card out, one after another
		cards.forEach((c, i) => tossOut(c, bx, by, i));

		await wait(cards.length * 210 + 900);
		cat.classList.remove("is-tossing");
		cat.classList.add("is-sleeping");
		zzz.classList.add("is-on");
	}

	async function wakeAndTake() {
		cat.classList.remove("is-sleeping");
		zzz.classList.remove("is-on");
		cat.classList.add("is-awake");
		await wait(420);

		// "heiya!" — it says it while it steals everything
		say.classList.add("is-on");
		cat.classList.add("is-happy");
		sayHeiya();
		await wait(700);

		const basket = cat.querySelector("[data-basket]");
		const br = basket.getBoundingClientRect();
		const bx = br.left + br.width / 2;
		const by = br.top + br.height / 2;

		const cards = [...document.querySelectorAll(".card")];
		cat.classList.add("is-scooping");

		cards.forEach((c, i) => {
			const r = c.getBoundingClientRect();
			if (!r.width) return;
			const dx = bx - (r.left + r.width / 2);
			const dy = by - (r.top + r.height / 2);
			setTimeout(() => {
				c.style.transition = "transform .78s cubic-bezier(.55,-.25,.35,1), opacity .78s ease-in";
				c.style.transformOrigin = "center";
				c.style.willChange = "transform, opacity";
				c.style.transform = `translate(${dx}px, ${dy}px) scale(.06) rotate(${rnd(-30, 30)}deg)`;
				c.style.opacity = "0";
			}, i * 145);
		});

		await wait(cards.length * 145 + 950);
		say.classList.remove("is-on");
		cat.classList.remove("is-happy", "is-scooping");
		cat.classList.add("is-satisfied");
	}

	async function blankPage() {
		veil.classList.add("is-on");
		await wait(760);
	}

	async function writeSlowly(text) {
		writeBox.classList.add("is-on");
		const span = writeBox.querySelector(".stray-text");
		await wait(560);
		for (const ch of text) {
			span.textContent += ch;
			await wait(ch === " " ? 210 : 450); // slow on purpose, but not a wait for the kettle
		}
		writeBox.classList.add("is-finished");
		await wait(900);
	}

	async function depart() {
		cat.classList.add("is-happy");
		await wait(800);

		plane.classList.add("is-arriving");
		await wait(1500);

		cat.classList.add("is-boarding");
		plane.classList.add("is-board");
		await wait(900);

		plane.classList.add("is-leaving");
		cat.classList.add("is-gone");
		await wait(2100);

		plane.classList.remove("is-leaving", "is-arriving");
		plane.classList.add("is-off");
		writeBox.classList.remove("is-finished");
		root.classList.add("is-quiet");
	}

	async function run() {
		mount();
		await intro();
		await wait(Math.max(1200, NAP_MS));
		if (!root) return;
		await wakeAndTake();
		await blankPage();
		await writeSlowly("Go Home...?");
		await depart();
	}

	/* ── go ──────────────────────────────────────────────── */

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", () => run(), { once: true });
	} else {
		run();
	}
})();

/* click-to-copy handle */
function copyToClipboard() {
	var textElement = document.getElementById("textToCopy");
	if (!textElement) return;

	var text = textElement.innerText.trim();

	if (navigator.clipboard && window.isSecureContext) {
		navigator.clipboard.writeText(text).catch(fallbackCopy);
	} else {
		fallbackCopy();
	}

	textElement.classList.add("clicked");
	setTimeout(function () {
		textElement.classList.remove("clicked");
	}, 1600);

	function fallbackCopy() {
		var textArea = document.createElement("textarea");
		textArea.value = text;
		textArea.setAttribute("readonly", "");
		textArea.style.position = "fixed";
		textArea.style.opacity = "0";
		document.body.appendChild(textArea);
		textArea.select();
		try {
			document.execCommand("copy");
		} catch (e) {
			/* no clipboard access — nothing to do */
		}
		document.body.removeChild(textArea);
	}
}

/* lazy-load every image that has not opted out */
document.querySelectorAll("img:not([loading])").forEach(function (img) {
	img.loading = "lazy";
});

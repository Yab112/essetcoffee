// On slow connections the JS bundle can take many seconds to arrive, and a
// React onClick does nothing until hydration. This inline script (rendered in
// <head>) handles taps on [data-theme-toggle] before then. It writes the same
// "theme" localStorage key next-themes reads, so state stays consistent.
export const themeToggleScript = `window.addEventListener("click",function(e){if(window.__themeToggleReady)return;var t=e.target,b=t&&t.closest&&t.closest("[data-theme-toggle]");if(!b)return;var d=document.documentElement,k=!d.classList.contains("dark");d.classList.toggle("dark",k);d.style.colorScheme=k?"dark":"light";try{localStorage.setItem("theme",k?"dark":"light")}catch(_){}e.__themeToggled=true},true);`;

const timeline = gsap.timeline({ paused: true });
window.__timelines = { "proof-showcase": timeline };

const posts = [...document.querySelectorAll(".post")];
const evidence = document.querySelector(".evidence");
const heroTimes = [0.1, 0.74, 1.25];

posts.slice(0, 3).forEach((post, index) => {
  const hero = post.cloneNode(true);
  hero.classList.add("hero");
  hero.style.left = (116 + index * 580) + "px";
  evidence.append(hero);
  timeline.from(hero, {
    opacity: 0, y: 35, scale: 0.95, duration: 0.2, ease: "power3.out"
  }, heroTimes[index]);
  timeline.set(hero, { opacity: 0 }, 1.8);
});

const postTimes = [1.80, 1.80, 1.80, 1.94, 2.23, 2.50, 2.75, 2.97, 3.17, 3.34, 3.49, 3.62, 3.73, 3.82, 3.90];
posts.forEach((post, index) => {
  timeline.from(post, { opacity: 0, y: 18, duration: 0.11, ease: "power2.out" }, postTimes[index]);
});

function reveal(scene, previous, at) {
  timeline.from(scene, { xPercent: 100, duration: 0.22, ease: "power3.inOut" }, at);
  timeline.set(previous, { opacity: 0 }, at + 0.22);
  timeline.from(scene + " .flow-content > div:first-child", { opacity: 0, y: 33, duration: 0.28, ease: "power2.out" }, at + 0.09);
  timeline.from(scene + " .interface", { opacity: 0, scale: 0.97, duration: 0.24, ease: "sine.out" }, at + 0.13);
}
reveal(".checkout", ".evidence", 4.8);
reveal(".checkin", ".checkout", 6.5);
timeline.from(".cursor", { opacity: 0, x: 55, y: 35, duration: 0.23, ease: "power2.out" }, 7.31);
timeline.to(".check-button", { scale: 0.98, duration: 0.08, yoyo: true, repeat: 1 }, 7.82);
reveal(".result", ".checkin", 8.1);
timeline.from(".status span", { scale: 0.1, opacity: 0, duration: 0.28, ease: "back.out(1.6)" }, 8.42);

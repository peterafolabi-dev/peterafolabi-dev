// Each question has the text, four options, the index of the right option, and a short reason.
const QUESTIONS = [
  { q: "Which HTML tag is best for the main menu of a website?", options: ["<nav>", "<div>", "<menuitem>", "<section>"], answer: 0, why: "<nav> tells browsers and screen readers that these links are for moving around the site." },
  { q: "What does CSS stand for?", options: ["Computer Style System", "Cascading Style Sheets", "Creative Style Syntax", "Coded Site Styles"], answer: 1, why: "Styles cascade: when rules clash, the browser has an order for choosing the winner." },
  { q: "Which CSS line puts items side by side in a flexible row?", options: ["float: row", "position: flex", "display: flex", "align: row"], answer: 2, why: "display: flex turns the parent into a flex container. Its items sit in a row by default." },
  { q: "What does 1rem equal?", options: ["The font size of the parent", "The font size of the html element", "One percent of the screen", "Always 10 pixels"], answer: 1, why: "rem means root em. The root is the html element, which is usually 16 pixels." },
  { q: "Which method finds the first element that matches a CSS selector?", options: ["querySelector()", "getElement()", "findFirst()", "selectAll()"], answer: 0, why: "querySelector returns the first match. querySelectorAll returns all of them." },
  { q: "What is typeof [] in JavaScript?", options: ["\"array\"", "\"list\"", "\"object\"", "\"undefined\""], answer: 2, why: "Arrays are objects. Use Array.isArray() to check for an array." },
  { q: "What can localStorage save directly?", options: ["Only strings", "Any object", "Only numbers", "Whole files"], answer: 0, why: "It stores text, so objects must go through JSON.stringify first." },
  { q: "Which one stops a form from reloading the page?", options: ["event.stop()", "form.pause()", "return null", "event.preventDefault()"], answer: 3, why: "preventDefault cancels the browser's normal action, which is to send the form and reload." },
  { q: "What stops a timer made with setInterval?", options: ["stopTimer()", "clearInterval()", "endInterval()", "timer.stop()"], answer: 1, why: "setInterval returns an id. Pass that id to clearInterval." },
  { q: "Which CSS rule changes the layout on small screens?", options: ["@screen", "@mobile", "@media", "@responsive"], answer: 2, why: "A media query applies styles only when a condition is true, such as a maximum width." }
];

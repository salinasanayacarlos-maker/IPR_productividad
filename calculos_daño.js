
// =====================================================


// PRODUCTIVIDAD DE POZOS - CINCO MÉTODOS IPR


// Archivo: calculos_daño.js


// =====================================================





"use strict";





document.addEventListener("DOMContentLoaded", () => {





 // -------------------- UTILIDADES --------------------





 const $ = id => document.getElementById(id);


 const number = id => Number($(id).value);





 const fmt = (n, d = 3) => Number(n).toLocaleString("es-MX", {


   minimumFractionDigits: 0,


   maximumFractionDigits: d


 });





 function error(id, message = "") {


   if ($(id)) $(id).textContent = message;


 }





 function text(id, value) {


   if ($(id)) $(id).textContent = value;


 }





 function steps(id, items) {


   const list = $(id);


   if (!list) return;





   list.replaceChildren();


   list.classList.add("procedure-equations");





   items.forEach(item => {


     const li = document.createElement("li");





     const description = document.createElement("div");


     description.className = "procedure-description";


     description.textContent = item.description;





     const equation = document.createElement("div");


     equation.className = "procedure-equation";





     equation.innerHTML = `


       <math xmlns="http://www.w3.org/1998/Math/MathML" display="block">


         ${item.math}


       </math>


     `;





     li.append(description, equation);


     list.appendChild(li);


   });


 }





 // -------------------- ESTILOS --------------------





 const visualStyles = document.createElement("style");





 visualStyles.textContent = `


   .procedure-equations {


     list-style: decimal;


     padding-left: 1.5rem;


   }





   .procedure-equations li {


     margin: 0 0 1.15rem;


     padding: .85rem 1rem;


     border: 1px solid #dce3ea;


     border-radius: 12px;


     background: #fff;


   }





   .procedure-description {


     margin-bottom: .55rem;


     color: #526273;


     line-height: 1.5;


   }





   .procedure-equation {


     overflow-x: auto;


     padding: .35rem .2rem;


     color: #172b43;


     text-align: center;


   }





   .procedure-equation math {


     font-size: 1.16rem;


     margin: .15rem auto;


   }





   canvas[id$="_chart"] {


     display: block;


     width: 100% !important;


     height: 430px !important;


     max-width: 100%;


   }





   @media (max-width: 640px) {


     .procedure-equations li {


       padding: .7rem .55rem;


     }





     .procedure-equation math {


       font-size: 1rem;


     }





     canvas[id$="_chart"] {


       height: 360px !important;


     }


   }


 `;





 document.head.appendChild(visualStyles);





 function showResults(prefix) {


   if ($(`${prefix}_empty`)) {


     $(`${prefix}_empty`).hidden = true;


   }





   if ($(`${prefix}_results`)) {


     $(`${prefix}_results`).hidden = false;


   }


 }





 function hideResults(prefix) {


   if ($(`${prefix}_empty`)) {


     $(`${prefix}_empty`).hidden = false;


   }





   if ($(`${prefix}_results`)) {


     $(`${prefix}_results`).hidden = true;


   }





   error(`${prefix}_error`);





   const list = $(`${prefix}_steps`);


   if (list) list.replaceChildren();


 }





 function validPositive(values) {


   return values.every(v => Number.isFinite(v) && v > 0);


 }





 // -------------------- NAVEGACIÓN --------------------





 function showSection(id) {


   document.querySelectorAll(".seccion").forEach(section => {


     section.classList.toggle("active", section.id === id);


   });





   document.querySelectorAll(".nav-btn").forEach(button => {


     button.classList.toggle("active", button.dataset.section === id);


   });





   window.scrollTo({ top: 0, behavior: "smooth" });





   requestAnimationFrame(() => {


     if (id === "radial" && window.iprResults.radial)


       drawCurve("rd_chart", window.iprResults.radial);





     if (id === "vogel" && window.iprResults.vogel)


       drawCurve("vg_chart", window.iprResults.vogel);





     if (id === "generalizado" && window.iprResults.generalizado)


       drawCurve("gn_chart", window.iprResults.generalizado);





     if (id === "standing" && window.iprResults.standing)


       drawCurve("st_chart", window.iprResults.standing);





     if (id === "jbg" && window.iprResults.jbg)


       drawJBG(window.iprResults.jbg);


   });


 }





 document.querySelectorAll(".nav-btn").forEach(button => {


   button.type = "button";





   button.addEventListener("click", () => {


     showSection(button.dataset.section);


   });


 });





 document.querySelectorAll("[data-go]").forEach(element => {


   if (element.tagName === "BUTTON") {


     element.type = "button";


   }





   element.addEventListener("click", event => {


     event.preventDefault();


     showSection(element.dataset.go);


   });


 });





 document.querySelectorAll(".method-card[data-go]").forEach(card => {


   card.addEventListener("click", event => {


     if (event.target.closest("button")) return;


     showSection(card.dataset.go);


   });


 });





 window.iprResults = {


   radial: null,


   vogel: null,


   generalizado: null,


   standing: null,


   jbg: null


 };





 // -------------------- GRÁFICAS EN CANVAS --------------------





 function canvasDimensions(id) {


   const canvas = $(id);


   if (!canvas) return null;





   const rect = canvas.getBoundingClientRect();





   const width = Math.max(300, rect.width || 600);





   const height = window.matchMedia("(max-width: 640px)").matches


     ? 360


     : 430;





   canvas.style.width = "100%";


   canvas.style.height = `${height}px`;





   const ratio = window.devicePixelRatio || 1;





   canvas.width = Math.round(width * ratio);


   canvas.height = Math.round(height * ratio);





   const ctx = canvas.getContext("2d");





   ctx.setTransform(ratio, 0, 0, ratio, 0, 0);





   return { canvas, ctx, width, height };


 }





 function drawPlaceholder(id, message) {


   const d = canvasDimensions(id);


   if (!d) return;





   d.ctx.clearRect(0, 0, d.width, d.height);





   d.ctx.fillStyle = "#657487";


   d.ctx.font = "14px Arial";


   d.ctx.textAlign = "center";





   d.ctx.fillText(


     message,


     d.width / 2,


     d.height / 2


   );


 }





 // =====================================================


 // FUNCIÓN GENERAL PARA DIBUJAR GRÁFICAS


 // =====================================================





 function drawXY(id, points, xLabel, yLabel, xMax, yMax, options = {}) {





   const d = canvasDimensions(id);


   if (!d) return;





   const { ctx, width: w, height: h } = d;





   const m = {


     left: 75,


     right: 25,


     top: 25,


     bottom: 60


   };





   const pw = w - m.left - m.right;


   const ph = h - m.top - m.bottom;





   // Permite establecer un mínimo distinto de cero


   const xMin = Number.isFinite(options.xMin)


     ? options.xMin


     : 0;





   const xRange = xMax - xMin;





   if (


     !Number.isFinite(xRange) ||


     xRange <= 0 ||


     !Number.isFinite(yMax) ||


     yMax <= 0


   ) {


     return;


   }





   // Conversión de coordenadas


   const X = x => m.left + ((x - xMin) / xRange) * pw;


   const Y = y => m.top + ph - (y / yMax) * ph;





   ctx.clearRect(0, 0, w, h);





   // Cuadrícula y valores de los ejes


   ctx.font = "11px Arial";


   ctx.strokeStyle = "#dce3ea";


   ctx.fillStyle = "#526273";


   ctx.lineWidth = 1;





   for (let i = 0; i <= 5; i++) {





     const x = m.left + pw * i / 5;


     const y = m.top + ph * i / 5;





     // Líneas verticales


     ctx.beginPath();


     ctx.moveTo(x, m.top);


     ctx.lineTo(x, m.top + ph);


     ctx.stroke();





     // Líneas horizontales


     ctx.beginPath();


     ctx.moveTo(m.left, y);


     ctx.lineTo(m.left + pw, y);


     ctx.stroke();





     // Valores eje X


     const xValue = xMin + xRange * i / 5;





     ctx.textAlign = "center";


     ctx.fillText(fmt(xValue, 1), x, h - 35);





     // Valores eje Y


     ctx.textAlign = "right";


     ctx.fillText(


       fmt(yMax * (1 - i / 5), 4),


       m.left - 10,


       y + 4


     );


   }





   // Nombre del eje X


   ctx.fillStyle = "#263445";


   ctx.font = "12px Arial";


   ctx.textAlign = "center";





   ctx.fillText(


     xLabel,


     m.left + pw / 2,


     h - 8


   );





   // Nombre del eje Y


   ctx.save();





   ctx.translate(17, m.top + ph / 2);


   ctx.rotate(-Math.PI / 2);





   ctx.fillText(yLabel, 0, 0);





   ctx.restore();





   // Recortar los trazos al área de la gráfica


   ctx.save();





   ctx.beginPath();


   ctx.rect(m.left, m.top, pw, ph);


   ctx.clip();





   // Dibujar curva o recta


   if (points && points.length) {





     ctx.strokeStyle = options.color || "#b18c42";


     ctx.lineWidth = 3;


     ctx.lineJoin = "round";


     ctx.lineCap = "round";





     ctx.beginPath();





     points.forEach((p, i) => {





       if (i === 0) {


         ctx.moveTo(X(p.x), Y(p.y));


       } else {


         ctx.lineTo(X(p.x), Y(p.y));


       }





     });





     ctx.stroke();


   }





   // Dibujar punto de prueba


   if (options.testPoint) {





     ctx.fillStyle = "#183d60";





     ctx.beginPath();





     ctx.arc(


       X(options.testPoint.x),


       Y(options.testPoint.y),


       5,


       0,


       Math.PI * 2


     );





     ctx.fill();


   }





   // Dibujar puntos experimentales JBG


   if (options.scatterPoints) {





     options.scatterPoints.forEach(point => {





       ctx.beginPath();





       ctx.arc(


         X(point.x),


         Y(point.y),


         6,


         0,


         Math.PI * 2


       );





       ctx.fillStyle = "#183d60";


       ctx.fill();





       ctx.strokeStyle = "#ffffff";


       ctx.lineWidth = 1.5;


       ctx.stroke();





     });


   }





   ctx.restore();


 }





 // -------------------- CURVAS IPR --------------------





 function drawCurve(canvasId, result) {





   if (!result) return;





   const points = [];





   const maxP = result.pr;





   const maxQ = Math.max(


     result.qmax,


     result.qo || 0


   ) * 1.08 || 1;





   for (let i = 0; i <= 100; i++) {





     const p = maxP * i / 100;





     let q = 0;





     if (result.kind === "radial") {





       q = result.J * (result.pr - p);





     } else if (result.kind === "vogel") {





       const r = p / result.pr;





       q = result.qmax * (


         1 - 0.2 * r - 0.8 * r * r


       );





     } else if (result.kind === "generalizado") {





       if (p >= result.pb) {





         q = result.J * (result.pr - p);





       } else {





         const r = p / result.pb;





         q = result.qb + result.qc * (


           1 - 0.2 * r - 0.8 * r * r


         );


       }





     } else if (result.kind === "standing") {





       const x = 1 - p / result.pr;





       q = result.qref * (


         1.8 * result.ef * x -


         0.8 * result.ef * result.ef * x * x


       );





       q = Math.max(0, q);


     }





     points.push({


       x: Math.max(0, q),


       y: p


     });


   }





   drawXY(


     canvasId,


     points,


     "Gasto de aceite, qo (bpd)",


     "Presión de fondo fluyendo, pwf (psi)",


     maxQ,


     maxP,


     {


       testPoint: result.qo !== undefined


         ? {


             x: result.qo,


             y: result.pwf


           }


         : null


     }


   );


 }





 // =====================================================


 // MÉTODO 1: FLUJO RADIAL


 // =====================================================





 $("radialForm").addEventListener("submit", event => {





   event.preventDefault();


   error("rd_error");





   const pe = number("rd_pe");


   const k = number("rd_k");


   const h = number("rd_h");


   const bo = number("rd_bo");


   const mu = number("rd_mu");


   const re = number("rd_re");


   const rw = number("rd_rw");


   const skin = number("rd_s");





   if (!validPositive([pe, k, h, bo, mu, re, rw]) || re <= rw) {





     error(


       "rd_error",


       "Introduce valores positivos y verifica que el radio de drene sea mayor que el radio del pozo."


     );





     return;


   }





   const denominator = Math.log(re / rw) + skin;





   if (denominator <= 0) {





     error(


       "rd_error",


       "El término ln(re/rw) + S debe ser positivo. Revisa el factor de daño."


     );





     return;


   }





   const J = 0.00708 * k * h / (


     bo * mu * denominator


   );





   const qmax = J * pe;





   const result = {


     kind: "radial",


     pr: pe,


     J,


     qmax


   };





   window.iprResults.radial = result;





   text("rd_j", fmt(J, 6));


   text("rd_qmax", fmt(qmax));





   steps("rd_steps", [





     {


       description: "Sustitución del término geométrico:",


       math: `


         <mrow>


           <mi>D</mi><mo>=</mo>


           <mi>ln</mi><mo>(</mo>


           <mfrac>


             <msub><mi>r</mi><mi>e</mi></msub>


             <msub><mi>r</mi><mi>w</mi></msub>


           </mfrac>


           <mo>)</mo><mo>+</mo><mi>S</mi>


           <mo>=</mo><mn>${fmt(denominator, 6)}</mn>


         </mrow>


       `


     },





     {


       description: "Índice de productividad, sustituyendo los datos:",


       math: `


         <mrow>


           <mi>J</mi><mo>=</mo>


           <mfrac>


             <mrow>


               <mn>0.00708</mn><mo>(</mo><mn>${fmt(k)}</mn>


               <mo>)(</mo><mn>${fmt(h)}</mn><mo>)</mo>


             </mrow>


             <mrow>


               <mo>(</mo><mn>${fmt(bo)}</mn><mo>)(</mo>


               <mn>${fmt(mu)}</mn><mo>)(</mo>


               <mn>${fmt(denominator, 6)}</mn><mo>)</mo>


             </mrow>


           </mfrac>


           <mo>=</mo><mn>${fmt(J, 6)}</mn>


           <mspace width=".3em"/><mtext>bpd/psi</mtext>


         </mrow>


       `


     },





     {


       description: "Gasto máximo del pozo:",


       math: `


         <mrow>


           <msub><mi>q</mi><mi>max</mi></msub><mo>=</mo>


           <mi>J</mi><msub><mi>p</mi><mi>e</mi></msub>


           <mo>=</mo>


           <mo>(</mo><mn>${fmt(J, 6)}</mn><mo>)(</mo>


           <mn>${fmt(pe)}</mn><mo>)</mo>


           <mo>=</mo><mn>${fmt(qmax)}</mn>


           <mspace width=".3em"/><mtext>bpd</mtext>


         </mrow>


       `


     }





   ]);





   showResults("rd");


   drawCurve("rd_chart", result);


 });





 // =====================================================


 // MÉTODO 2: VOGEL


 // =====================================================





 $("vogelForm").addEventListener("submit", event => {





   event.preventDefault();


   error("vg_error");





   const qo = number("vg_q");


   const pwf = number("vg_pwf");


   const pr = number("vg_pr");





   if (


     !validPositive([qo, pr]) ||


     !Number.isFinite(pwf) ||


     pwf < 0 ||


     pwf >= pr


   ) {





     error(


       "vg_error",


       "El gasto y pR deben ser positivos; pwf debe ser mayor o igual a cero y menor que pR."


     );





     return;


   }





   const r = pwf / pr;





   const F = 1 - 0.2 * r - 0.8 * r * r;





   if (F <= 0) {


     error("vg_error", "La expresión de Vogel no es positiva para estos datos.");


     return;


   }





   const qmax = qo / F;


   const J = qo / (pr - pwf);





   const result = {


     kind: "vogel",


     qo,


     pwf,


     pr,


     qmax,


     J


   };





   window.iprResults.vogel = result;





   text("vg_qmax", fmt(qmax));


   text("vg_j", fmt(J, 6));





   steps("vg_steps", [





     {


       description: "Relación entre la presión de fondo fluyendo y la presión del yacimiento:",


       math: `


         <mrow>


           <mi>r</mi><mo>=</mo>


           <mfrac>


             <msub><mi>p</mi><mi>wf</mi></msub>


             <msub><mi>p</mi><mi>R</mi></msub>


           </mfrac>


           <mo>=</mo>


           <mfrac><mn>${fmt(pwf)}</mn><mn>${fmt(pr)}</mn></mfrac>


           <mo>=</mo><mn>${fmt(r, 6)}</mn>


         </mrow>


       `


     },





     {


       description: "Sustitución en la expresión de Vogel:",


       math: `


         <mrow>


           <mi>F</mi><mo>=</mo><mn>1</mn>


           <mo>−</mo><mn>0.2</mn>


           <mo>(</mo><mn>${fmt(r, 6)}</mn><mo>)</mo>


           <mo>−</mo><mn>0.8</mn>


           <msup>


             <mrow><mo>(</mo><mn>${fmt(r, 6)}</mn><mo>)</mo></mrow>


             <mn>2</mn>


           </msup>


           <mo>=</mo><mn>${fmt(F, 6)}</mn>


         </mrow>


       `


     },





     {


       description: "Cálculo del gasto máximo:",


       math: `


         <mrow>


           <msub><mi>q</mi><mi>max</mi></msub><mo>=</mo>


           <mfrac><msub><mi>q</mi><mi>o</mi></msub><mi>F</mi></mfrac>


           <mo>=</mo>


           <mfrac><mn>${fmt(qo)}</mn><mn>${fmt(F, 6)}</mn></mfrac>


           <mo>=</mo><mn>${fmt(qmax)}</mn>


           <mspace width=".3em"/><mtext>bpd</mtext>


         </mrow>


       `


     },





     {


       description: "Índice de productividad aparente:",


       math: `


         <mrow>


           <mi>J</mi><mo>=</mo>


           <mfrac>


             <msub><mi>q</mi><mi>o</mi></msub>


             <mrow>


               <msub><mi>p</mi><mi>R</mi></msub>


               <mo>−</mo>


               <msub><mi>p</mi><mi>wf</mi></msub>


             </mrow>


           </mfrac>


           <mo>=</mo>


           <mfrac>


             <mn>${fmt(qo)}</mn>


             <mrow>


               <mn>${fmt(pr)}</mn><mo>−</mo><mn>${fmt(pwf)}</mn>


             </mrow>


           </mfrac>


           <mo>=</mo><mn>${fmt(J, 6)}</mn>


           <mspace width=".3em"/><mtext>bpd/psi</mtext>


         </mrow>


       `


     }





   ]);





   showResults("vg");


   drawCurve("vg_chart", result);


 });





 // =====================================================


 // MÉTODO 3: VOGEL GENERALIZADO


 // =====================================================





 $("genForm").addEventListener("submit", event => {





   event.preventDefault();


   error("gn_error");





   const qo = number("gn_q");


   const pwf = number("gn_pwf");


   const pr = number("gn_pr");


   const pb = number("gn_pb");





   const selected = document.querySelector(


     'input[name="gen_case"]:checked'


   );





   const requestedCase = selected ? selected.value : "A";





   if (


     !validPositive([qo, pr, pb]) ||


     !Number.isFinite(pwf) ||


     pwf < 0 ||


     pwf >= pr ||


     pb > pr


   ) {





     error(


       "gn_error",


       "Verifica los datos: qo, pR y pb deben ser positivos; 0 ≤ pwf < pR y pb ≤ pR."


     );





     return;


   }





   const actualCase = pwf >= pb ? "A" : "B";





   if (requestedCase !== actualCase) {





     error(


       "gn_error",


       `Los datos corresponden al Caso ${actualCase}, porque pwf ${actualCase === "A" ? "es mayor o igual" : "es menor"} que pb. Cambia la selección del caso.`


     );





     return;


   }





   let J, qb, qc, qmax, F = null;





   if (actualCase === "A") {





     if (pr === pwf) {


       error("gn_error", "La diferencia pR − pwf no puede ser cero para calcular J.");


       return;


     }





     J = qo / (pr - pwf);


     qb = J * (pr - pb);


     qc = J * pb / 1.8;





   } else {





     const r = pwf / pb;





     F = 1 - 0.2 * r - 0.8 * r * r;





     const den = (pr - pb) + (pb / 1.8) * F;





     if (F < 0 || den <= 0) {





       error(


         "gn_error",


         "No se puede calcular el Caso B con estos datos. Revisa pwf, pb y pR."


       );





       return;


     }





     J = qo / den;


     qb = J * (pr - pb);


     qc = J * pb / 1.8;


   }





   qmax = qb + qc;





   const result = {


     kind: "generalizado",


     qo,


     pwf,


     pr,


     pb,


     J,


     qb,


     qc,


     qmax,


     actualCase


   };





   window.iprResults.generalizado = result;





   text("gn_j", fmt(J, 6));


   text("gn_qb", fmt(qb));


   text("gn_qc", fmt(qc));


   text("gn_qmax", fmt(qmax));





   const jEquation = actualCase === "A"





     ? `


       <mrow>


         <mi>J</mi><mo>=</mo>


         <mfrac>


           <msub><mi>q</mi><mi>o</mi></msub>


           <mrow>


             <msub><mi>p</mi><mi>R</mi></msub>


             <mo>−</mo>


             <msub><mi>p</mi><mi>wf</mi></msub>


           </mrow>


         </mfrac>


         <mo>=</mo>


         <mfrac>


           <mn>${fmt(qo)}</mn>


           <mrow><mn>${fmt(pr)}</mn><mo>−</mo><mn>${fmt(pwf)}</mn></mrow>


         </mfrac>


         <mo>=</mo><mn>${fmt(J, 6)}</mn>


       </mrow>


     `





     : `


       <mrow>


         <mi>F</mi><mo>=</mo><mn>${fmt(F, 6)}</mn>


         <mo>;</mo><mspace width=".5em"/>


         <mi>J</mi><mo>=</mo>


         <mfrac>


           <mn>${fmt(qo)}</mn>


           <mrow>


             <mo>(</mo><mn>${fmt(pr)}</mn>


             <mo>−</mo><mn>${fmt(pb)}</mn><mo>)</mo>


             <mo>+</mo>


             <mfrac><mn>${fmt(pb)}</mn><mn>1.8</mn></mfrac>


             <mo>(</mo><mn>${fmt(F, 6)}</mn><mo>)</mo>


           </mrow>


         </mfrac>


         <mo>=</mo><mn>${fmt(J, 6)}</mn>


       </mrow>


     `;





   steps("gn_steps", [





     {


       description: `Identificación del Caso ${actualCase} con las presiones introducidas:`,


       math: `


         <mrow>


           <msub><mi>p</mi><mi>wf</mi></msub><mo>=</mo><mn>${fmt(pwf)}</mn>


           <mspace width=".5em"/><mo>;</mo><mspace width=".5em"/>


           <msub><mi>p</mi><mi>b</mi></msub><mo>=</mo><mn>${fmt(pb)}</mn>


           <mspace width=".5em"/><mtext>psi</mtext>


         </mrow>


       `


     },





     {


       description: actualCase === "A"


         ? "Índice de productividad para el Caso A:"


         : "Factor de Vogel e índice de productividad para el Caso B:",


       math: jEquation


     },





     {


       description: "Gasto a la presión de burbuja:",


       math: `


         <mrow>


           <msub><mi>q</mi><mi>b</mi></msub><mo>=</mo>


           <mi>J</mi><mo>(</mo>


           <msub><mi>p</mi><mi>R</mi></msub>


           <mo>−</mo>


           <msub><mi>p</mi><mi>b</mi></msub>


           <mo>)</mo><mo>=</mo>


           <mn>${fmt(qb)}</mn>


           <mspace width=".3em"/><mtext>bpd</mtext>


         </mrow>


       `


     },





     {


       description: "Parámetro de la región bifásica:",


       math: `


         <mrow>


           <msub><mi>q</mi><mi>c</mi></msub><mo>=</mo>


           <mi>J</mi>


           <mfrac><msub><mi>p</mi><mi>b</mi></msub><mn>1.8</mn></mfrac>


           <mo>=</mo><mn>${fmt(qc)}</mn>


           <mspace width=".3em"/><mtext>bpd</mtext>


         </mrow>


       `


     },





     {


       description: "Gasto máximo:",


       math: `


         <mrow>


           <msub><mi>q</mi><mi>max</mi></msub><mo>=</mo>


           <msub><mi>q</mi><mi>b</mi></msub>


           <mo>+</mo>


           <msub><mi>q</mi><mi>c</mi></msub>


           <mo>=</mo>


           <mn>${fmt(qb)}</mn><mo>+</mo><mn>${fmt(qc)}</mn>


           <mo>=</mo><mn>${fmt(qmax)}</mn>


           <mspace width=".3em"/><mtext>bpd</mtext>


         </mrow>


       `


     }





   ]);





   showResults("gn");


   drawCurve("gn_chart", result);


 });





 // Actualizar automáticamente el selector del caso.


 ["gn_pwf", "gn_pb"].forEach(id => {





   $(id).addEventListener("input", () => {





     const pwf = number("gn_pwf");


     const pb = number("gn_pb");





     if (Number.isFinite(pwf) && Number.isFinite(pb)) {





       const value = pwf >= pb ? "A" : "B";





       const radio = document.querySelector(


         `input[name="gen_case"][value="${value}"]`


       );





       if (radio) radio.checked = true;


     }


   });


 });





 // =====================================================


 // MÉTODO 4: STANDING


 // =====================================================





 $("standingForm").addEventListener("submit", event => {





   event.preventDefault();


   error("st_error");





   const qo = number("st_q");


   const pwf = number("st_pwf");


   const pr = number("st_pr");


   const ef = number("st_ef");





   if (


     !validPositive([qo, pr, ef]) ||


     !Number.isFinite(pwf) ||


     pwf < 0 ||


     pwf > pr


   ) {





     error(


       "st_error",


       "Revisa los datos: q, pR y EF deben ser positivos; pwf debe estar entre cero y pR."


     );





     return;


   }





   const x = 1 - pwf / pr;





   const denominator =


     1.8 * ef * x -


     0.8 * ef * ef * x * x;





   if (denominator <= 0) {





     error(


       "st_error",


       "La expresión de Standing no es positiva. Revisa la eficiencia de flujo y las presiones."


     );





     return;


   }





   const qref = qo / denominator;





   const pprime = pr - (pr - pwf) * ef;





   const factor = ef <= 1


     ? (1.8 * ef - 0.8 * ef * ef)


     : (0.624 + 0.376 * ef);





   const qmaxEF = qref * factor;





   const result = {


     kind: "standing",


     qo,


     pwf,


     pr,


     ef,


     qref,


     qmax: qmaxEF,


     pprime


   };





   window.iprResults.standing = result;





   text("st_pprime", fmt(pprime));


   text("st_qmax1", fmt(qref));


   text("st_qmaxef", fmt(qmaxEF));





   steps("st_steps", [





     {


       description: "Cálculo de la presión equivalente:",


       math: `


         <mrow>


           <msub>


             <mrow><msup><mi>p</mi><mo>′</mo></msup></mrow>


             <mi>wf</mi>


           </msub>


           <mo>=</mo>


           <msub><mi>p</mi><mi>R</mi></msub>


           <mo>−</mo>


           <mo>(</mo>


           <msub><mi>p</mi><mi>R</mi></msub>


           <mo>−</mo>


           <msub><mi>p</mi><mi>wf</mi></msub>


           <mo>)</mo>


           <mi>EF</mi>


           <mo>=</mo><mn>${fmt(pprime)}</mn>


           <mspace width=".3em"/><mtext>psi</mtext>


         </mrow>


       `


     },





     {


       description: "Sustitución en el término de Standing:",


       math: `


         <mrow>


           <mi>T</mi><mo>=</mo>


           <mn>1.8</mn><mo>(</mo><mn>${fmt(ef)}</mn><mo>)</mo>


           <mo>(</mo>


           <mn>1</mn><mo>−</mo>


           <mfrac><mn>${fmt(pwf)}</mn><mn>${fmt(pr)}</mn></mfrac>


           <mo>)</mo>


           <mo>−</mo>


           <mn>0.8</mn>


           <msup><mn>${fmt(ef)}</mn><mn>2</mn></msup>


           <msup>


             <mrow>


               <mo>(</mo>


               <mn>1</mn><mo>−</mo>


               <mfrac><mn>${fmt(pwf)}</mn><mn>${fmt(pr)}</mn></mfrac>


               <mo>)</mo>


             </mrow>


             <mn>2</mn>


           </msup>


           <mo>=</mo><mn>${fmt(denominator, 6)}</mn>


         </mrow>


       `


     },





     {


       description: "Potencial de referencia con EF = 1:",


       math: `


         <mrow>


           <msub>


             <mi>q</mi>


             <mrow>


               <mi>max</mi><mo>(</mo><mi>EF</mi>


               <mo>=</mo><mn>1</mn><mo>)</mo>


             </mrow>


           </msub>


           <mo>=</mo>


           <mfrac><msub><mi>q</mi><mi>o</mi></msub><mi>T</mi></mfrac>


           <mo>=</mo>


           <mfrac><mn>${fmt(qo)}</mn><mn>${fmt(denominator, 6)}</mn></mfrac>


           <mo>=</mo><mn>${fmt(qref)}</mn>


           <mspace width=".3em"/><mtext>bpd</mtext>


         </mrow>


       `


     },





     {


       description: "Factor de eficiencia aplicado:",


       math: `


         <mrow>


           <mi>f</mi><mo>=</mo><mn>${fmt(factor, 6)}</mn>


         </mrow>


       `


     },





     {


       description: "Potencial del pozo considerando la eficiencia de flujo:",


       math: `


         <mrow>


           <msub>


             <mi>q</mi>


             <mrow><mi>max</mi><mo>,</mo><mi>EF</mi></mrow>


           </msub>


           <mo>=</mo><mn>${fmt(qref)}</mn>


           <mo>×</mo><mn>${fmt(factor, 6)}</mn>


           <mo>=</mo><mn>${fmt(qmaxEF)}</mn>


           <mspace width=".3em"/><mtext>bpd</mtext>


         </mrow>


       `


     }





   ]);





   showResults("st");


   drawCurve("st_chart", result);


 });





 // =====================================================


 // MÉTODO 5: JONES, BLOUNT Y GLAZE


 // =====================================================





 function parseJBG() {





   const pws = number("jbg_pws");


   const raw = $("jbg_data").value.trim();





   if (!Number.isFinite(pws) || pws <= 0) {


     throw new Error("La presión estática debe ser positiva.");


   }





   const lines = raw.split(/\n+/)


     .map(line => line.trim())


     .filter(Boolean);





   const data = lines.map((line, index) => {





     const parts = line.split(/[;,\s]+/).filter(Boolean);





     if (parts.length !== 2) {


       throw new Error(


         `Renglón ${index + 1}: introduce gasto y presión fluyendo separados por coma.`


       );


     }





     const q = Number(parts[0]);


     const pwf = Number(parts[1]);





     if (


       !Number.isFinite(q) ||


       !Number.isFinite(pwf) ||


       q <= 0 ||


       pwf < 0 ||


       pwf >= pws


     ) {


       throw new Error(


         `Renglón ${index + 1}: q debe ser positivo y pwf debe estar entre cero y pws.`


       );


     }





     return {


       q,


       pwf,


       dp: pws - pwf,


       y: (pws - pwf) / q


     };


   });





   if (data.length < 2) {


     throw new Error("Se requieren al menos dos pruebas.");


   }





   if (new Set(data.map(d => d.q)).size < 2) {


     throw new Error("Los gastos deben ser distintos.");


   }





   return { pws, data };


 }





 // =====================================================


 // GRÁFICA JBG CORREGIDA


 // =====================================================





 function drawJBG(result) {





   if (!result || !result.data || result.data.length < 2) {


     return;


   }





   // Obtener límites experimentales


   const gastos = result.data.map(d => d.q);


   const valoresY = result.data.map(d => d.y);





   const minQ = Math.min(...gastos);


   const maxQ = Math.max(...gastos);





   // Escala horizontal: basada en los gastos experimentales


   const xMin = Math.max(0, minQ - (maxQ - minQ) * 0.12);


   const xMax = maxQ + (maxQ - minQ) * 0.12;





   // Calcular los valores de la recta en los extremos


   const yInicio = result.a * xMin + result.b;


   const yFinal = result.a * xMax + result.b;





   // Escala vertical: considera tanto los datos como la regresión


   const maxYData = Math.max(...valoresY);





   const maxYRecta = Math.max(


     yInicio,


     yFinal,


     0


   );





   const maxY = Math.max(


     maxYData,


     maxYRecta


   ) * 1.20;





   // Evitar una escala vertical nula


   const escalaY = maxY > 0 ? maxY : 1;





   // Generar la recta de regresión


   const points = [];





   for (let i = 0; i <= 100; i++) {





     const q = xMin + (xMax - xMin) * i / 100;





     const y = result.a * q + result.b;





     points.push({


       x: q,


       y: y


     });


   }





   // Puntos experimentales


   const scatterPoints = result.data.map(d => ({


     x: d.q,


     y: d.y


   }));





   // Dibujar gráfica


   drawXY(


     "jbg_chart",


     points,


     "Gasto, q (bpd)",


     "Δp/q (psi/bpd)",


     xMax,


     escalaY,


     {


       color: "#b18c42",


       scatterPoints: scatterPoints,


       xMin: xMin


     }


   );


 }





 // -----------------------------------------------------


 // EVENTO DE CÁLCULO JBG


 // -----------------------------------------------------





 $("jbgForm").addEventListener("submit", event => {





   event.preventDefault();


   error("jbg_error");





   let parsed;





   try {


     parsed = parseJBG();


   } catch (err) {


     error("jbg_error", err.message);


     return;


   }





   const { pws, data } = parsed;


   const n = data.length;





   // Promedios


   const meanX = data.reduce(


     (sum, d) => sum + d.q, 0


   ) / n;





   const meanY = data.reduce(


     (sum, d) => sum + d.y, 0


   ) / n;





   // Regresión lineal


   const sxx = data.reduce(


     (sum, d) => sum + (d.q - meanX) ** 2, 0


   );





   const sxy = data.reduce(


     (sum, d) => sum + (d.q - meanX) * (d.y - meanY), 0


   );





   const a = sxy / sxx;


   const b = meanY - a * meanX;





   if (!Number.isFinite(a) || !Number.isFinite(b)) {





     error(


       "jbg_error",


       "No fue posible realizar la regresión con los datos introducidos."


     );





     return;


   }





   // Cálculo del gasto máximo


   let qmax;





   if (Math.abs(a) < 1e-14) {





     if (b <= 0) {


       error(


         "jbg_error",


         "La regresión no produce un gasto máximo positivo."


       );


       return;


     }





     qmax = pws / b;





   } else {





     const disc = b * b + 4 * a * pws;





     if (disc < 0) {


       error("jbg_error", "El discriminante es negativo; revisa los datos.");


       return;


     }





     const roots = [


       (-b + Math.sqrt(disc)) / (2 * a),


       (-b - Math.sqrt(disc)) / (2 * a)


     ].filter(value => Number.isFinite(value) && value > 0);





     if (!roots.length) {


       error(


         "jbg_error",


         "No se encontró una raíz positiva para el gasto máximo."


       );





       return;


     }





     qmax = Math.max(...roots);


   }





   const bp = b + a * qmax;





   const ratio = Math.abs(b) > 1e-14


     ? bp / b


     : null;





   const result = {


     pws,


     data,


     a,


     b,


     qmax,


     bp,


     ratio


   };





   window.iprResults.jbg = result;





   // Mostrar resultados


   text("jbg_a", fmt(a, 8));


   text("jbg_b", fmt(b, 8));


   text("jbg_qmax", fmt(qmax));


   text("jbg_bp", fmt(bp, 8));





   text(


     "jbg_ratio",


     ratio === null ? "No definido (b = 0)" : fmt(ratio, 5)


   );





   // Desarrollo matemático


   steps("jbg_steps", [





     {


       description: "Cálculo de la caída de presión y variable transformada para cada prueba:",


       math: `


         <mrow>


           <mi>Δ</mi><mi>p</mi><mo>=</mo>


           <msub><mi>p</mi><mi>ws</mi></msub>


           <mo>−</mo>


           <msub><mi>p</mi><mi>wf</mi></msub>


           <mspace width="1em"/><mo>;</mo><mspace width="1em"/>


           <mi>y</mi><mo>=</mo>


           <mfrac><mrow><mi>Δ</mi><mi>p</mi></mrow><mi>q</mi></mfrac>


         </mrow>


       `


     },





     {


       description: "Regresión lineal por mínimos cuadrados:",


       math: `


         <mrow>


           <mi>y</mi><mo>=</mo><mi>a</mi><mi>q</mi>


           <mo>+</mo><mi>b</mi><mo>=</mo>


           <mn>${fmt(a, 8)}</mn><mi>q</mi>


           <mo>+</mo><mn>${fmt(b, 8)}</mn>


         </mrow>


       `


     },





     {


       description: "Ecuación de Jones, Blount y Glaze para pwf = 0:",


       math: `


         <mrow>


           <mi>a</mi><msup><mi>q</mi><mn>2</mn></msup>


           <mo>+</mo><mi>b</mi><mi>q</mi>


           <mo>−</mo><msub><mi>p</mi><mi>ws</mi></msub>


           <mo>=</mo>


           <mn>${fmt(a, 8)}</mn><msup><mi>q</mi><mn>2</mn></msup>


           <mo>+</mo><mo>(</mo><mn>${fmt(b, 8)}</mn><mo>)</mo>


           <mi>q</mi><mo>−</mo><mn>${fmt(pws)}</mn>


           <mo>=</mo><mn>0</mn>


         </mrow>


       `


     },





     {


       description: "Raíz positiva de la ecuación cuadrática:",


       math: `


         <mrow>


           <msub><mi>q</mi><mi>max</mi></msub>


           <mo>=</mo><mn>${fmt(qmax)}</mn>


           <mspace width=".3em"/><mtext>bpd</mtext>


         </mrow>


       `


     },





     {


       description: "Parámetro b′:",


       math: `


         <mrow>


           <msup><mi>b</mi><mo>′</mo></msup>


           <mo>=</mo><mi>b</mi><mo>+</mo>


           <mi>a</mi><msub><mi>q</mi><mi>max</mi></msub>


           <mo>=</mo><mn>${fmt(b, 8)}</mn>


           <mo>+</mo><mo>(</mo><mn>${fmt(a, 8)}</mn><mo>)</mo>


           <mo>(</mo><mn>${fmt(qmax)}</mn><mo>)</mo>


           <mo>=</mo><mn>${fmt(bp, 8)}</mn>


         </mrow>


       `


     },





     {


       description: "Relación entre los parámetros:",


       math: ratio === null


         ? `<mtext>No definida porque b = 0</mtext>`


         : `


           <mrow>


             <mfrac>


               <msup><mi>b</mi><mo>′</mo></msup>


               <mi>b</mi>


             </mfrac>


             <mo>=</mo><mn>${fmt(ratio, 5)}</mn>


           </mrow>


         `


     }





   ]);





   // Tabla de resultados


   const tbody = $("jbg_table");


   tbody.replaceChildren();





   data.forEach((d, index) => {





     const tr = document.createElement("tr");





     [


       index + 1,


       fmt(d.q),


       fmt(d.dp),


       fmt(d.y, 6)


     ].forEach(value => {





       const td = document.createElement("td");


       td.textContent = value;


       tr.appendChild(td);





     });





     tbody.appendChild(tr);


   });





   // Mostrar resultados y dibujar la gráfica


   showResults("jbg");


   drawJBG(result);





 });





 // =====================================================


 // RESTABLECER FORMULARIOS


 // =====================================================





 const resetConfigs = [





   ["radialForm", "rd", "rd_chart", "La gráfica aparecerá después de realizar el cálculo.", "radial"],





   ["vogelForm", "vg", "vg_chart", "La gráfica aparecerá después de realizar el cálculo.", "vogel"],





   ["genForm", "gn", "gn_chart", "La gráfica aparecerá después de realizar el cálculo.", "generalizado"],





   ["standingForm", "st", "st_chart", "La gráfica aparecerá después de realizar el cálculo.", "standing"],





   ["jbgForm", "jbg", "jbg_chart", "La gráfica aparecerá después de realizar el cálculo.", "jbg"]





 ];





 resetConfigs.forEach(([formId, prefix, chartId, message, key]) => {





   $(formId).addEventListener("reset", () => {





     setTimeout(() => {





       hideResults(prefix);





       window.iprResults[key] = null;





       if (key === "jbg") {


         $("jbg_table").replaceChildren();


       }





       drawPlaceholder(chartId, message);





     }, 0);


   });


 });





 // =====================================================


 // INICIALIZACIÓN DE GRÁFICAS


 // =====================================================





 drawPlaceholder(


   "rd_chart",


   "La gráfica aparecerá después de realizar el cálculo."


 );





 drawPlaceholder(


   "vg_chart",


   "La gráfica aparecerá después de realizar el cálculo."


 );





 drawPlaceholder(


   "gn_chart",


   "La gráfica aparecerá después de realizar el cálculo."


 );





 drawPlaceholder(


   "st_chart",


   "La gráfica aparecerá después de realizar el cálculo."


 );





 drawPlaceholder(


   "jbg_chart",


   "La gráfica aparecerá después de realizar el cálculo."


 );





 // =====================================================


 // REDIMENSIONAMIENTO DE GRÁFICAS


 // =====================================================





 window.addEventListener("resize", () => {





   const active = document.querySelector(".seccion.active");





   if (!active) return;





   const id = active.id;





   if (id === "radial" && window.iprResults.radial) {


     drawCurve("rd_chart", window.iprResults.radial);


   }





   if (id === "vogel" && window.iprResults.vogel) {


     drawCurve("vg_chart", window.iprResults.vogel);


   }





   if (id === "generalizado" && window.iprResults.generalizado) {


     drawCurve("gn_chart", window.iprResults.generalizado);


   }





   if (id === "standing" && window.iprResults.standing) {


     drawCurve("st_chart", window.iprResults.standing);


   }





   if (id === "jbg" && window.iprResults.jbg) {


     drawJBG(window.iprResults.jbg);


   }





 });





});


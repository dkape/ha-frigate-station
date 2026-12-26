// node_modules/@lit/reactive-element/css-tag.js
var e = globalThis, t = e.ShadowRoot && (e.ShadyCSS === void 0 || e.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, n = Symbol(), r = /* @__PURE__ */ new WeakMap(), i = class {
	constructor(e, t, r) {
		if (this._$cssResult$ = !0, r !== n) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
		this.cssText = e, this.t = t;
	}
	get styleSheet() {
		let e = this.o, n = this.t;
		if (t && e === void 0) {
			let t = n !== void 0 && n.length === 1;
			t && (e = r.get(n)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), t && r.set(n, e));
		}
		return e;
	}
	toString() {
		return this.cssText;
	}
}, a = (e) => new i(typeof e == "string" ? e : e + "", void 0, n), o = (e, ...t) => new i(e.length === 1 ? e[0] : t.reduce((t, n, r) => t + ((e) => {
	if (!0 === e._$cssResult$) return e.cssText;
	if (typeof e == "number") return e;
	throw Error("Value passed to 'css' function must be a 'css' function result: " + e + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
})(n) + e[r + 1], e[0]), e, n), s = (n, r) => {
	if (t) n.adoptedStyleSheets = r.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
	else for (let t of r) {
		let r = document.createElement("style"), i = e.litNonce;
		i !== void 0 && r.setAttribute("nonce", i), r.textContent = t.cssText, n.appendChild(r);
	}
}, c = t ? (e) => e : (e) => e instanceof CSSStyleSheet ? ((e) => {
	let t = "";
	for (let n of e.cssRules) t += n.cssText;
	return a(t);
})(e) : e, { is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: f, getOwnPropertySymbols: p, getPrototypeOf: m } = Object, h = globalThis, g = h.trustedTypes, _ = g ? g.emptyScript : "", v = h.reactiveElementPolyfillSupport, y = (e, t) => e, b = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? _ : null;
				break;
			case Object:
			case Array: e = e == null ? e : JSON.stringify(e);
		}
		return e;
	},
	fromAttribute(e, t) {
		let n = e;
		switch (t) {
			case Boolean:
				n = e !== null;
				break;
			case Number:
				n = e === null ? null : Number(e);
				break;
			case Object:
			case Array: try {
				n = JSON.parse(e);
			} catch {
				n = null;
			}
		}
		return n;
	}
}, x = (e, t) => !l(e, t), S = {
	attribute: !0,
	type: String,
	converter: b,
	reflect: !1,
	useDefault: !1,
	hasChanged: x
};
Symbol.metadata ??= Symbol("metadata"), h.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var C = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = S) {
		if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
			let n = Symbol(), r = this.getPropertyDescriptor(e, n, t);
			r !== void 0 && u(this.prototype, e, r);
		}
	}
	static getPropertyDescriptor(e, t, n) {
		let { get: r, set: i } = d(this.prototype, e) ?? {
			get() {
				return this[t];
			},
			set(e) {
				this[t] = e;
			}
		};
		return {
			get: r,
			set(t) {
				let a = r?.call(this);
				i?.call(this, t), this.requestUpdate(e, a, n);
			},
			configurable: !0,
			enumerable: !0
		};
	}
	static getPropertyOptions(e) {
		return this.elementProperties.get(e) ?? S;
	}
	static _$Ei() {
		if (this.hasOwnProperty(y("elementProperties"))) return;
		let e = m(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(y("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(y("properties"))) {
			let e = this.properties, t = [...f(e), ...p(e)];
			for (let n of t) this.createProperty(n, e[n]);
		}
		let e = this[Symbol.metadata];
		if (e !== null) {
			let t = litPropertyMetadata.get(e);
			if (t !== void 0) for (let [e, n] of t) this.elementProperties.set(e, n);
		}
		this._$Eh = /* @__PURE__ */ new Map();
		for (let [e, t] of this.elementProperties) {
			let n = this._$Eu(e, t);
			n !== void 0 && this._$Eh.set(n, e);
		}
		this.elementStyles = this.finalizeStyles(this.styles);
	}
	static finalizeStyles(e) {
		let t = [];
		if (Array.isArray(e)) {
			let n = new Set(e.flat(1 / 0).reverse());
			for (let e of n) t.unshift(c(e));
		} else e !== void 0 && t.push(c(e));
		return t;
	}
	static _$Eu(e, t) {
		let n = t.attribute;
		return !1 === n ? void 0 : typeof n == "string" ? n : typeof e == "string" ? e.toLowerCase() : void 0;
	}
	constructor() {
		super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
	}
	_$Ev() {
		this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
	}
	addController(e) {
		(this._$EO ??= /* @__PURE__ */ new Set()).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
	}
	removeController(e) {
		this._$EO?.delete(e);
	}
	_$E_() {
		let e = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
		for (let n of t.keys()) this.hasOwnProperty(n) && (e.set(n, this[n]), delete this[n]);
		e.size > 0 && (this._$Ep = e);
	}
	createRenderRoot() {
		let e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
		return s(e, this.constructor.elementStyles), e;
	}
	connectedCallback() {
		this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
	}
	enableUpdating(e) {}
	disconnectedCallback() {
		this._$EO?.forEach((e) => e.hostDisconnected?.());
	}
	attributeChangedCallback(e, t, n) {
		this._$AK(e, n);
	}
	_$ET(e, t) {
		let n = this.constructor.elementProperties.get(e), r = this.constructor._$Eu(e, n);
		if (r !== void 0 && !0 === n.reflect) {
			let i = (n.converter?.toAttribute === void 0 ? b : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? b : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? x)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
			this.C(e, t, n);
		}
		!1 === this.isUpdatePending && (this._$ES = this._$EP());
	}
	C(e, t, { useDefault: n, reflect: r, wrapped: i }, a) {
		n && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, a ?? t ?? this[e]), !0 !== i || a !== void 0) || (this._$AL.has(e) || (this.hasUpdated || n || (t = void 0), this._$AL.set(e, t)), !0 === r && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
	}
	async _$EP() {
		this.isUpdatePending = !0;
		try {
			await this._$ES;
		} catch (e) {
			Promise.reject(e);
		}
		let e = this.scheduleUpdate();
		return e != null && await e, !this.isUpdatePending;
	}
	scheduleUpdate() {
		return this.performUpdate();
	}
	performUpdate() {
		if (!this.isUpdatePending) return;
		if (!this.hasUpdated) {
			if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
				for (let [e, t] of this._$Ep) this[e] = t;
				this._$Ep = void 0;
			}
			let e = this.constructor.elementProperties;
			if (e.size > 0) for (let [t, n] of e) {
				let { wrapped: e } = n, r = this[t];
				!0 !== e || this._$AL.has(t) || r === void 0 || this.C(t, void 0, n, r);
			}
		}
		let e = !1, t = this._$AL;
		try {
			(e = this.shouldUpdate(t)) ? (this.willUpdate(t), this._$EO?.forEach((e) => e.hostUpdate?.()), this.update(t)) : this._$EM();
		} catch (t) {
			throw e = !1, this._$EM(), t;
		}
		e && this._$AE(t);
	}
	willUpdate(e) {}
	_$AE(e) {
		this._$EO?.forEach((e) => e.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
	}
	_$EM() {
		this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
	}
	get updateComplete() {
		return this.getUpdateComplete();
	}
	getUpdateComplete() {
		return this._$ES;
	}
	shouldUpdate(e) {
		return !0;
	}
	update(e) {
		this._$Eq &&= this._$Eq.forEach((e) => this._$ET(e, this[e])), this._$EM();
	}
	updated(e) {}
	firstUpdated(e) {}
};
C.elementStyles = [], C.shadowRootOptions = { mode: "open" }, C[y("elementProperties")] = /* @__PURE__ */ new Map(), C[y("finalized")] = /* @__PURE__ */ new Map(), v?.({ ReactiveElement: C }), (h.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/lit-html/lit-html.js
var w = globalThis, T = (e) => e, E = w.trustedTypes, D = E ? E.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, O = "$lit$", k = `lit$${Math.random().toFixed(9).slice(2)}$`, A = "?" + k, j = `<${A}>`, M = document, N = () => M.createComment(""), ee = (e) => e === null || typeof e != "object" && typeof e != "function", te = Array.isArray, ne = (e) => te(e) || typeof e?.[Symbol.iterator] == "function", re = "[ 	\n\f\r]", ie = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, ae = /-->/g, oe = />/g, se = RegExp(`>|${re}(?:([^\\s"'>=/]+)(${re}*=${re}*(?:[^ 	
\r"'\`<>=]|("|')|))|$)`, "g"), ce = /'/g, le = /"/g, ue = /^(?:script|style|textarea|title)$/i, de = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), P = de(1), fe = de(2), pe = Symbol.for("lit-noChange"), F = Symbol.for("lit-nothing"), me = /* @__PURE__ */ new WeakMap(), he = M.createTreeWalker(M, 129);
function ge(e, t) {
	if (!te(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return D === void 0 ? t : D.createHTML(t);
}
var _e = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = ie;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, (c = o.exec(n)) !== null);) u = o.lastIndex, o === ie ? c[1] === "!--" ? o = ae : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = se) : (ue.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = se) : o = oe : o === se ? c[0] === ">" ? (o = i ?? ie, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? se : c[3] === "\"" ? le : ce) : o === le || o === ce ? o = se : o === ae || o === oe ? o = ie : (o = se, i = void 0);
		let d = o === se && e[t + 1].startsWith("/>") ? " " : "";
		a += o === ie ? n + j : l >= 0 ? (r.push(s), n.slice(0, l) + O + n.slice(l) + k + d) : n + k + (l === -2 ? t : d);
	}
	return [ge(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, et = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = _e(t, n);
		if (this.el = e.createElement(l, r), he.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = he.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(O)) {
					let t = u[o++], n = i.getAttribute(e).split(k), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? at : r[1] === "?" ? ot : r[1] === "@" ? st : it
					}), i.removeAttribute(e);
				} else e.startsWith(k) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (ue.test(i.tagName)) {
					let e = i.textContent.split(k), t = e.length - 1;
					if (t > 0) {
						i.textContent = E ? E.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], N()), he.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], N());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === A) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(k, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += k.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = M.createElement("template");
		return n.innerHTML = e, n;
	}
};
function tt(e, t, n = e, r) {
	if (t === pe) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = ee(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e))._$AT(e, n, r), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = tt(e, i._$AS(e, t.values), i, r)), t;
}
var nt = class {
	constructor(e, t) {
		this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = t;
	}
	get parentNode() {
		return this._$AM.parentNode;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	u(e) {
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? M).importNode(t, !0);
		he.currentNode = r;
		let i = he.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new rt(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new ct(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = he.nextNode(), a++);
		}
		return he.currentNode = M, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, rt = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = F, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
	}
	get parentNode() {
		let e = this._$AA.parentNode, t = this._$AM;
		return t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e;
	}
	get startNode() {
		return this._$AA;
	}
	get endNode() {
		return this._$AB;
	}
	_$AI(e, t = this) {
		e = tt(this, e, t), ee(e) ? e === F || e == null || e === "" ? (this._$AH !== F && this._$AR(), this._$AH = F) : e !== this._$AH && e !== pe && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? ne(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== F && ee(this._$AH) ? this._$AA.nextSibling.data = e : this.T(M.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = et.createElement(ge(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new nt(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = me.get(e.strings);
		return t === void 0 && me.set(e.strings, t = new et(e)), t;
	}
	k(t) {
		te(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(N()), this.O(N()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = T(e).nextSibling;
			T(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, it = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = F, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = F;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = tt(this, e, t, 0), (a = !ee(e) || e !== this._$AH && e !== pe) && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) (s = tt(this, r[n + o], t, o)) === pe && (s = this._$AH[o]), a ||= !ee(s) || s !== this._$AH[o], s === F ? e = F : e !== F && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === F ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, at = class extends it {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === F ? void 0 : e;
	}
}, ot = class extends it {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== F);
	}
}, st = class extends it {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = tt(this, e, t, 0) ?? F) === pe) return;
		let n = this._$AH, r = e === F && n !== F || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== F && (n === F || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, ct = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		tt(this, e);
	}
};
(0, w.litHtmlPolyfillSupport)?.(et, rt), (w.litHtmlVersions ??= []).push("3.3.3");
var lt = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new rt(t.insertBefore(N(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, ut = globalThis, I = class extends C {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = lt(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return pe;
	}
};
I._$litElement$ = !0, I.finalized = !0, ut.litElementHydrateSupport?.({ LitElement: I }), (0, ut.litElementPolyfillSupport)?.({ LitElement: I }), (ut.litElementVersions ??= []).push("4.2.2");
// src/api/ws-client.ts
var dt = "/api/frigate_station/";
function L(e) {
	if (typeof e != "string" || e.length === 0) return null;
	let t = e.trim();
	return !t.startsWith(dt) || t.startsWith("//") || t.includes("..") || /[\s\0\r\n]/.test(t) ? null : t;
}
function ft(e) {
	let t = L(e);
	return !t || typeof window > "u" || !window.location?.host ? null : `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}${t}`;
}
function pt(e) {
	if (typeof e != "string" || !e.includes("?")) return null;
	let t = e.indexOf("?"), n = new URLSearchParams(e.slice(t + 1)).get("exp");
	if (!n) return null;
	let r = Number(n);
	return !Number.isFinite(r) || r <= 0 ? null : r * 1e3;
}
var mt = class {
	constructor(e) {
		this.hass = e;
	}
	async getConfig(e) {
		let t = { type: "frigate_station/config/get" };
		return e && (t.entry_id = e), this.hass.callWS(t);
	}
	async listEvents(e = {}) {
		let t = {
			type: "frigate_station/events/list",
			limit: e.limit ?? 50
		};
		e.cameras?.length && (t.cameras = e.cameras), e.labels?.length && (t.labels = e.labels), e.zones?.length && (t.zones = e.zones), e.sub_labels?.length && (t.sub_labels = e.sub_labels), e.has_clip !== void 0 && (t.has_clip = e.has_clip), e.has_snapshot !== void 0 && (t.has_snapshot = e.has_snapshot), e.after !== void 0 && (t.after = e.after), e.before !== void 0 && (t.before = e.before);
		let n = await this.hass.callWS(t);
		return Array.isArray(n?.events) ? n.events : [];
	}
	async setEventRetain(e, t) {
		return this.hass.callWS({
			type: "frigate_station/events/retain",
			event_id: e,
			retain: t
		});
	}
	async deleteEvent(e) {
		return this.hass.callWS({
			type: "frigate_station/events/delete",
			event_id: e
		});
	}
	async listReviews(e = {}) {
		let t = {
			type: "frigate_station/reviews/list",
			limit: e.limit ?? 50
		};
		e.cameras?.length && (t.cameras = e.cameras), e.severity && (t.severity = e.severity), e.reviewed !== void 0 && (t.reviewed = e.reviewed), e.after !== void 0 && (t.after = e.after), e.before !== void 0 && (t.before = e.before);
		let n = await this.hass.callWS(t);
		return Array.isArray(n?.reviews) ? n.reviews : [];
	}
	async markReviewed(e, t = !0) {
		return e.length === 0 ? { updated: 0 } : this.hass.callWS({
			type: "frigate_station/reviews/mark_reviewed",
			review_ids: e,
			reviewed: t
		});
	}
	async getRecordingSegments(e, t, n) {
		return (await this.getRecordingSegmentsWithVod(e, t, n)).segments;
	}
	async getRecordingSegmentsWithVod(e, t, n) {
		let r = await this.hass.callWS({
			type: "frigate_station/recordings/segments",
			camera: e,
			after: t,
			before: n
		});
		return {
			camera: r?.camera ?? e,
			segments: Array.isArray(r?.segments) ? r.segments : [],
			vod_url: r?.vod_url ?? null
		};
	}
	async getBirdseye() {
		return this.hass.callWS({
			type: "frigate_station/birdseye",
			action: "get"
		});
	}
	async setBirdseyeMode(e) {
		return this.hass.callWS({
			type: "frigate_station/birdseye",
			action: "set_mode",
			mode: e
		});
	}
	async toggleBirdseye(e) {
		return this.hass.callWS({
			type: "frigate_station/birdseye",
			action: "toggle",
			enabled: e
		});
	}
	async sendPtzCommand(e) {
		let t = {
			type: "frigate_station/ptz/command",
			camera: e.camera,
			action: e.action
		};
		return e.direction && (t.direction = e.direction), e.speed !== void 0 && (t.speed = e.speed), e.preset && (t.preset = e.preset), this.hass.callWS(t);
	}
	async getSystemStats() {
		return this.hass.callWS({ type: "frigate_station/system/stats" });
	}
	async getStreamUrls(e, t) {
		let n = {
			type: "frigate_station/stream/urls",
			stream: e
		};
		return t && (n.camera = t), this.hass.callWS(n);
	}
	async sendWebRtcOffer(e, t) {
		return this.hass.callWS({
			type: "frigate_station/stream/webrtc_offer",
			stream: e,
			sdp: t
		});
	}
	async getVodUrl(e, t, n) {
		return this.hass.callWS({
			type: "frigate_station/vod/url",
			camera: e,
			start: Math.floor(t),
			end: Math.floor(n)
		});
	}
	async getPtzInfo(e) {
		return this.hass.callWS({
			type: "frigate_station/ptz/info",
			camera: e
		});
	}
	async toggleCameraFeature(e, t, n) {
		return this.hass.callWS({
			type: "frigate_station/camera/toggle",
			camera: e,
			feature: t,
			enabled: n
		});
	}
	async subscribeEvents(e, t, n) {
		if (!this.hass.connection?.subscribeMessage) return () => void 0;
		let r = {
			type: "frigate_station/events/subscribe",
			channels: e
		};
		return n?.length && (r.cameras = n), this.hass.connection.subscribeMessage(t, r);
	}
	async searchSemantic(e) {
		let t = {
			type: "frigate_station/search/semantic",
			query: e.query,
			search_type: e.search_type ?? "thumbnail",
			limit: e.limit ?? 25,
			offset: e.offset ?? 0
		};
		e.cameras?.length && (t.cameras = e.cameras), e.labels?.length && (t.labels = e.labels), e.zones?.length && (t.zones = e.zones), e.sub_labels?.length && (t.sub_labels = e.sub_labels), e.after !== void 0 && (t.after = e.after), e.before !== void 0 && (t.before = e.before), e.min_score !== void 0 && (t.min_score = e.min_score);
		let n = await this.hass.callWS(t);
		return {
			query: n?.query ?? e.query,
			search_type: n?.search_type ?? e.search_type ?? "thumbnail",
			results: Array.isArray(n?.results) ? n.results : []
		};
	}
	async listExports(e) {
		let t = { type: "frigate_station/exports/list" };
		e && (t.entry_id = e);
		let n = await this.hass.callWS(t);
		return Array.isArray(n?.exports) ? n.exports : [];
	}
	async createExport(e) {
		let t = {
			type: "frigate_station/exports/create",
			camera: e.camera,
			start_time: Math.floor(e.start_time),
			end_time: Math.floor(e.end_time)
		};
		return e.source && (t.source = e.source), e.name && (t.name = e.name), e.export_case_id && (t.export_case_id = e.export_case_id), e.chapters && (t.chapters = e.chapters), this.hass.callWS(t);
	}
	async deleteExports(e, t) {
		if (e.length === 0) return {
			deleted_ids: [],
			count: 0
		};
		let n = {
			type: "frigate_station/exports/delete",
			export_ids: e
		};
		return t && (n.entry_id = t), this.hass.callWS(n);
	}
};
// src/player/backoff.ts
function ht(e, t = Math.random, n = 1e3, r = 3e4) {
	let i = Number.isFinite(e) ? Math.max(0, Math.floor(e)) : 0, a = Number.isFinite(n) && n > 0 ? n : 1e3, o = Math.min(Number.isFinite(r) && r >= a ? r : 3e4, a * 2 ** i), s = t();
	return Math.round((Number.isFinite(s) ? Math.max(0, Math.min(1, s)) : .5) * o);
}
var gt = class {
	constructor(e = {}) {
		this.attempt = 0, this.timerId = null, this.rng = e.rng ?? Math.random, this.baseMs = e.baseMs ?? 1e3, this.capMs = e.capMs ?? 3e4;
	}
	getAttempt() {
		return this.attempt;
	}
	schedule(e) {
		this.cancel();
		let t = this.attempt, n = ht(t, this.rng, this.baseMs, this.capMs);
		return this.attempt += 1, this.timerId = setTimeout(() => {
			this.timerId = null, e();
		}, n), {
			attempt: t,
			delayMs: n
		};
	}
	cancel() {
		this.timerId !== null && (clearTimeout(this.timerId), this.timerId = null);
	}
	reset() {
		this.cancel(), this.attempt = 0;
	}
}, _t = [
	"webrtc",
	"mse",
	"hls",
	"snapshot"
];
function en() {
	return {
		phase: "idle",
		activeTransport: null,
		attemptedTransports: [],
		muted: !0,
		pttState: "idle",
		pttError: null,
		snapshotSrc: null,
		vodStatus: "idle",
		vodWindow: null,
		vodPaused: !1,
		vodPlaybackRate: 1,
		vodGapReason: null,
		metrics: {
			firstFrameMs: null,
			reconnectAttempt: 0,
			nextRetryDelayMs: null,
			nextRetryAtMs: null,
			hasAudioTrack: !1,
			twoWayAudioSupported: !1,
			audioCodec: null,
			lastErrorCode: null,
			lastErrorMessage: null,
			activeStreamName: null,
			tokenExpiresAtMs: null
		}
	};
}
function tn(e, t, n) {
	if (!n) {
		let n = `${e}_sub`;
		if (t.includes(n)) return n;
	}
	return e;
}
function nn(e, t) {
	let n = t.allowedTransports ?? _t, r = e === null ? 0 : n.indexOf(e) + 1, i = new Set(t.attempted ?? []);
	for (let e = Math.max(0, r); e < n.length; e += 1) {
		let r = n[e];
		if (!i.has(r) && (r !== "mse" || t.mseSupported) && (r !== "hls" || t.recordEnabled)) return r;
	}
	return null;
}
function rn(e, t) {
	if (e.phase === "disposed" && t.type !== "DISPOSE") return e;
	switch (t.type) {
		case "CONNECTING": {
			let n = e.attemptedTransports.includes(t.transport) ? e.attemptedTransports : [...e.attemptedTransports, t.transport];
			return {
				...e,
				phase: "connecting",
				activeTransport: t.transport,
				attemptedTransports: n,
				vodStatus: "idle",
				vodWindow: null,
				vodPaused: !1,
				vodPlaybackRate: 1,
				vodGapReason: null,
				metrics: {
					...e.metrics,
					activeStreamName: t.streamName,
					nextRetryDelayMs: null,
					nextRetryAtMs: null
				}
			};
		}
		case "FIRST_FRAME": {
			let n = t.transport === "snapshot" ? "degraded_snapshot" : "playing";
			return {
				...e,
				phase: n,
				activeTransport: t.transport,
				metrics: {
					...e.metrics,
					firstFrameMs: t.firstFrameMs,
					hasAudioTrack: t.hasAudioTrack ?? e.metrics.hasAudioTrack,
					twoWayAudioSupported: t.twoWayAudioSupported ?? e.metrics.twoWayAudioSupported,
					audioCodec: t.audioCodec === void 0 ? e.metrics.audioCodec : t.audioCodec,
					tokenExpiresAtMs: t.tokenExpiresAtMs === void 0 ? e.metrics.tokenExpiresAtMs : t.tokenExpiresAtMs,
					lastErrorCode: null,
					lastErrorMessage: null,
					nextRetryDelayMs: null,
					nextRetryAtMs: null
				}
			};
		}
		case "SNAPSHOT_FRAME": return {
			...e,
			phase: "degraded_snapshot",
			activeTransport: "snapshot",
			snapshotSrc: t.src,
			metrics: {
				...e.metrics,
				tokenExpiresAtMs: t.tokenExpiresAtMs === void 0 ? e.metrics.tokenExpiresAtMs : t.tokenExpiresAtMs,
				lastErrorCode: null,
				lastErrorMessage: null
			}
		};
		case "RECONNECTING": return {
			...e,
			phase: "reconnecting",
			metrics: {
				...e.metrics,
				reconnectAttempt: t.attempt,
				nextRetryDelayMs: t.delayMs,
				nextRetryAtMs: t.nowMs + t.delayMs,
				lastErrorCode: t.errorCode,
				lastErrorMessage: t.errorMessage
			}
		};
		case "OFFLINE": return {
			...e,
			phase: "offline",
			activeTransport: null,
			attemptedTransports: [],
			vodStatus: "idle",
			vodWindow: null,
			vodPaused: !1,
			vodPlaybackRate: 1,
			vodGapReason: null,
			metrics: {
				...e.metrics,
				nextRetryDelayMs: null,
				nextRetryAtMs: null,
				lastErrorCode: t.errorCode === void 0 ? e.metrics.lastErrorCode : t.errorCode,
				lastErrorMessage: t.errorMessage === void 0 ? e.metrics.lastErrorMessage : t.errorMessage
			}
		};
		case "PAUSED_HIDDEN": return {
			...e,
			phase: "paused_hidden",
			activeTransport: null
		};
		case "PLAYBACK_CLIP": return {
			...e,
			phase: "playback_clip",
			activeTransport: null,
			vodStatus: "idle",
			vodWindow: null,
			vodPaused: !1,
			vodPlaybackRate: 1,
			vodGapReason: null
		};
		case "VOD_LOADING": return {
			...e,
			phase: "playback_vod",
			activeTransport: "hls",
			vodStatus: "loading",
			vodWindow: t.window,
			vodPaused: t.paused,
			vodPlaybackRate: t.playbackRate,
			vodGapReason: null,
			metrics: {
				...e.metrics,
				activeStreamName: t.cameraName,
				lastErrorCode: null,
				lastErrorMessage: null,
				nextRetryDelayMs: null,
				nextRetryAtMs: null
			}
		};
		case "VOD_READY": return {
			...e,
			phase: "playback_vod",
			activeTransport: "hls",
			vodStatus: t.paused ? "paused" : "playing",
			vodWindow: t.window,
			vodPaused: t.paused,
			vodPlaybackRate: t.playbackRate,
			vodGapReason: null,
			metrics: {
				...e.metrics,
				tokenExpiresAtMs: t.tokenExpiresAtMs === void 0 ? e.metrics.tokenExpiresAtMs : t.tokenExpiresAtMs,
				lastErrorCode: null,
				lastErrorMessage: null
			}
		};
		case "VOD_STATE_CHANGED": return {
			...e,
			phase: "playback_vod",
			activeTransport: "hls",
			vodStatus: t.vodStatus,
			vodPaused: t.paused ?? e.vodPaused,
			vodPlaybackRate: t.playbackRate ?? e.vodPlaybackRate,
			vodGapReason: t.vodGapReason === void 0 ? e.vodGapReason : t.vodGapReason,
			metrics: {
				...e.metrics,
				lastErrorCode: t.errorCode === void 0 ? e.metrics.lastErrorCode : t.errorCode,
				lastErrorMessage: t.errorMessage === void 0 ? e.metrics.lastErrorMessage : t.errorMessage
			}
		};
		case "SET_MUTED": return {
			...e,
			muted: t.muted
		};
		case "SET_PTT": return {
			...e,
			pttState: t.pttState,
			pttError: t.pttError ?? null
		};
		case "TOKEN_REFRESHED": return {
			...e,
			metrics: {
				...e.metrics,
				tokenExpiresAtMs: t.tokenExpiresAtMs
			}
		};
		case "CAPABILITIES_UPDATED": return {
			...e,
			metrics: {
				...e.metrics,
				hasAudioTrack: t.hasAudioTrack,
				twoWayAudioSupported: t.twoWayAudioSupported,
				audioCodec: t.audioCodec,
				tokenExpiresAtMs: t.tokenExpiresAtMs === void 0 ? e.metrics.tokenExpiresAtMs : t.tokenExpiresAtMs
			}
		};
		case "RESET_ATTEMPTS": return {
			...e,
			attemptedTransports: [],
			metrics: {
				...e.metrics,
				reconnectAttempt: 0,
				nextRetryDelayMs: null,
				nextRetryAtMs: null
			}
		};
		case "DISPOSE": return {
			...e,
			phase: "disposed",
			activeTransport: null,
			vodStatus: "idle",
			vodWindow: null,
			vodPaused: !1,
			vodPlaybackRate: 1,
			vodGapReason: null,
			pttState: "idle",
			pttError: null
		};
	}
}
// src/player/transports/base.ts
var an = {
	wsConnectTimeoutMs: 1500,
	firstFrameTimeoutMs: 3e3,
	iceDisconnectedGraceMs: 2e3,
	iceGatheringCapMs: 500,
	stallTimeoutMs: 5e3,
	snapshotIntervalFocusedMs: 2e3,
	snapshotIntervalGridMs: 3e3,
	tokenRefreshLeadMs: 3e4
}, R = Number.isFinite || function(e) {
	return typeof e == "number" && isFinite(e);
}, on = Number.isSafeInteger || function(e) {
	return typeof e == "number" && Math.abs(e) <= sn;
}, sn = 2 ** 53 - 1 || 0x1fffffffffffff, z = /*#__PURE__*/ function(e) {
	return e.NETWORK_ERROR = "networkError", e.MEDIA_ERROR = "mediaError", e.KEY_SYSTEM_ERROR = "keySystemError", e.MUX_ERROR = "muxError", e.OTHER_ERROR = "otherError", e;
}({}), B = /*#__PURE__*/ function(e) {
	return e.KEY_SYSTEM_NO_KEYS = "keySystemNoKeys", e.KEY_SYSTEM_NO_ACCESS = "keySystemNoAccess", e.KEY_SYSTEM_NO_SESSION = "keySystemNoSession", e.KEY_SYSTEM_NO_CONFIGURED_LICENSE = "keySystemNoConfiguredLicense", e.KEY_SYSTEM_LICENSE_REQUEST_FAILED = "keySystemLicenseRequestFailed", e.KEY_SYSTEM_SERVER_CERTIFICATE_REQUEST_FAILED = "keySystemServerCertificateRequestFailed", e.KEY_SYSTEM_SERVER_CERTIFICATE_UPDATE_FAILED = "keySystemServerCertificateUpdateFailed", e.KEY_SYSTEM_SESSION_UPDATE_FAILED = "keySystemSessionUpdateFailed", e.KEY_SYSTEM_STATUS_OUTPUT_RESTRICTED = "keySystemStatusOutputRestricted", e.KEY_SYSTEM_STATUS_INTERNAL_ERROR = "keySystemStatusInternalError", e.KEY_SYSTEM_DESTROY_MEDIA_KEYS_ERROR = "keySystemDestroyMediaKeysError", e.KEY_SYSTEM_DESTROY_CLOSE_SESSION_ERROR = "keySystemDestroyCloseSessionError", e.KEY_SYSTEM_DESTROY_REMOVE_SESSION_ERROR = "keySystemDestroyRemoveSessionError", e.MANIFEST_LOAD_ERROR = "manifestLoadError", e.MANIFEST_LOAD_TIMEOUT = "manifestLoadTimeOut", e.MANIFEST_PARSING_ERROR = "manifestParsingError", e.MANIFEST_INCOMPATIBLE_CODECS_ERROR = "manifestIncompatibleCodecsError", e.LEVEL_EMPTY_ERROR = "levelEmptyError", e.PLAYLIST_UNCHANGED_ERROR = "playlistUnchangedError", e.LEVEL_LOAD_ERROR = "levelLoadError", e.LEVEL_LOAD_TIMEOUT = "levelLoadTimeOut", e.LEVEL_PARSING_ERROR = "levelParsingError", e.LEVEL_SWITCH_ERROR = "levelSwitchError", e.AUDIO_TRACK_LOAD_ERROR = "audioTrackLoadError", e.AUDIO_TRACK_LOAD_TIMEOUT = "audioTrackLoadTimeOut", e.SUBTITLE_LOAD_ERROR = "subtitleTrackLoadError", e.SUBTITLE_TRACK_LOAD_TIMEOUT = "subtitleTrackLoadTimeOut", e.FRAG_LOAD_ERROR = "fragLoadError", e.FRAG_LOAD_TIMEOUT = "fragLoadTimeOut", e.FRAG_DECRYPT_ERROR = "fragDecryptError", e.FRAG_PARSING_ERROR = "fragParsingError", e.FRAG_GAP = "fragGap", e.REMUX_ALLOC_ERROR = "remuxAllocError", e.KEY_LOAD_ERROR = "keyLoadError", e.KEY_LOAD_TIMEOUT = "keyLoadTimeOut", e.BUFFER_ADD_CODEC_ERROR = "bufferAddCodecError", e.BUFFER_INCOMPATIBLE_CODECS_ERROR = "bufferIncompatibleCodecsError", e.BUFFER_APPEND_ERROR = "bufferAppendError", e.BUFFER_APPENDING_ERROR = "bufferAppendingError", e.BUFFER_APPEND_NO_PROGRESS = "bufferAppendNoProgress", e.BUFFER_STALLED_ERROR = "bufferStalledError", e.BUFFER_FULL_ERROR = "bufferFullError", e.BUFFER_SEEK_OVER_HOLE = "bufferSeekOverHole", e.BUFFER_NUDGE_ON_STALL = "bufferNudgeOnStall", e.ASSET_LIST_LOAD_ERROR = "assetListLoadError", e.ASSET_LIST_LOAD_TIMEOUT = "assetListLoadTimeout", e.ASSET_LIST_PARSING_ERROR = "assetListParsingError", e.INTERSTITIAL_ASSET_ITEM_ERROR = "interstitialAssetItemError", e.INTERNAL_EXCEPTION = "internalException", e.INTERNAL_ABORTED = "aborted", e.ATTACH_MEDIA_ERROR = "attachMediaError", e.MEDIA_SOURCE_REQUIRES_RESET = "mediaSourceRequiresReset", e.UNKNOWN = "unknown", e;
}({}), V = /*#__PURE__*/ function(e) {
	return e.MEDIA_ATTACHING = "hlsMediaAttaching", e.MEDIA_ATTACHED = "hlsMediaAttached", e.MEDIA_DETACHING = "hlsMediaDetaching", e.MEDIA_DETACHED = "hlsMediaDetached", e.MEDIA_ENDED = "hlsMediaEnded", e.STALL_RESOLVED = "hlsStallResolved", e.BUFFER_RESET = "hlsBufferReset", e.BUFFER_CODECS = "hlsBufferCodecs", e.BUFFER_CREATED = "hlsBufferCreated", e.BUFFER_APPENDING = "hlsBufferAppending", e.BUFFER_APPENDED = "hlsBufferAppended", e.BUFFER_EOS = "hlsBufferEos", e.BUFFERED_TO_END = "hlsBufferedToEnd", e.BUFFER_FLUSHING = "hlsBufferFlushing", e.BUFFER_FLUSHED = "hlsBufferFlushed", e.MANIFEST_LOADING = "hlsManifestLoading", e.MANIFEST_LOADED = "hlsManifestLoaded", e.MANIFEST_PARSED = "hlsManifestParsed", e.LEVEL_SWITCHING = "hlsLevelSwitching", e.LEVEL_SWITCHED = "hlsLevelSwitched", e.LEVEL_LOADING = "hlsLevelLoading", e.LEVEL_LOADED = "hlsLevelLoaded", e.LEVEL_UPDATED = "hlsLevelUpdated", e.LEVEL_PTS_UPDATED = "hlsLevelPtsUpdated", e.LEVELS_UPDATED = "hlsLevelsUpdated", e.AUDIO_TRACKS_UPDATED = "hlsAudioTracksUpdated", e.AUDIO_TRACK_SWITCHING = "hlsAudioTrackSwitching", e.AUDIO_TRACK_SWITCHED = "hlsAudioTrackSwitched", e.AUDIO_TRACK_LOADING = "hlsAudioTrackLoading", e.AUDIO_TRACK_LOADED = "hlsAudioTrackLoaded", e.AUDIO_TRACK_UPDATED = "hlsAudioTrackUpdated", e.SUBTITLE_TRACKS_UPDATED = "hlsSubtitleTracksUpdated", e.SUBTITLE_TRACKS_CLEARED = "hlsSubtitleTracksCleared", e.SUBTITLE_TRACK_SWITCH = "hlsSubtitleTrackSwitch", e.SUBTITLE_TRACK_LOADING = "hlsSubtitleTrackLoading", e.SUBTITLE_TRACK_LOADED = "hlsSubtitleTrackLoaded", e.SUBTITLE_TRACK_UPDATED = "hlsSubtitleTrackUpdated", e.SUBTITLE_FRAG_PROCESSED = "hlsSubtitleFragProcessed", e.CUES_PARSED = "hlsCuesParsed", e.NON_NATIVE_TEXT_TRACKS_FOUND = "hlsNonNativeTextTracksFound", e.INIT_PTS_FOUND = "hlsInitPtsFound", e.FRAG_LOADING = "hlsFragLoading", e.FRAG_LOAD_EMERGENCY_ABORTED = "hlsFragLoadEmergencyAborted", e.FRAG_LOADED = "hlsFragLoaded", e.FRAG_DECRYPTED = "hlsFragDecrypted", e.FRAG_PARSING_INIT_SEGMENT = "hlsFragParsingInitSegment", e.FRAG_PARSING_USERDATA = "hlsFragParsingUserdata", e.FRAG_PARSING_METADATA = "hlsFragParsingMetadata", e.FRAG_PARSED = "hlsFragParsed", e.FRAG_BUFFERED = "hlsFragBuffered", e.FRAG_CHANGED = "hlsFragChanged", e.FPS_DROP = "hlsFpsDrop", e.FPS_DROP_LEVEL_CAPPING = "hlsFpsDropLevelCapping", e.MAX_AUTO_LEVEL_UPDATED = "hlsMaxAutoLevelUpdated", e.ERROR = "hlsError", e.DESTROYING = "hlsDestroying", e.KEY_LOADING = "hlsKeyLoading", e.KEY_LOADED = "hlsKeyLoaded", e.LIVE_BACK_BUFFER_REACHED = "hlsLiveBackBufferReached", e.BACK_BUFFER_REACHED = "hlsBackBufferReached", e.STEERING_MANIFEST_LOADED = "hlsSteeringManifestLoaded", e.ASSET_LIST_LOADING = "hlsAssetListLoading", e.ASSET_LIST_LOADED = "hlsAssetListLoaded", e.INTERSTITIALS_UPDATED = "hlsInterstitialsUpdated", e.INTERSTITIALS_BUFFERED_TO_BOUNDARY = "hlsInterstitialsBufferedToBoundary", e.INTERSTITIAL_ASSET_PLAYER_CREATED = "hlsInterstitialAssetPlayerCreated", e.INTERSTITIAL_STARTED = "hlsInterstitialStarted", e.INTERSTITIAL_ASSET_STARTED = "hlsInterstitialAssetStarted", e.INTERSTITIAL_ASSET_ENDED = "hlsInterstitialAssetEnded", e.INTERSTITIAL_ASSET_ERROR = "hlsInterstitialAssetError", e.INTERSTITIAL_ENDED = "hlsInterstitialEnded", e.INTERSTITIALS_PRIMARY_RESUMED = "hlsInterstitialsPrimaryResumed", e.PLAYOUT_LIMIT_REACHED = "hlsPlayoutLimitReached", e.EVENT_CUE_ENTER = "hlsEventCueEnter", e;
}({});
function cn(e) {
	return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}
var ln = { exports: {} }, un, dn = (un || (un = 1, (function(e, t) {
	(function(t) {
		var n = /^(?=((?:[a-zA-Z0-9+\-.]+:)?))\1(?=((?:\/\/[^\/?#]*)?))\2(?=((?:(?:[^?#\/]*\/)*[^;?#\/]*)?))\3((?:;[^?#]*)?)(\?[^#]*)?(#[^]*)?$/, r = /^(?=([^\/?#]*))\1([^]*)$/, i = /(?:\/|^)\.(?=\/)/g, a = /(?:\/|^)\.\.\/(?!\.\.\/)[^\/]*(?=\/)/g, o = {
			buildAbsoluteURL: function(e, t, n) {
				if (n ||= {}, e = e.trim(), !(t = t.trim())) {
					if (!n.alwaysNormalize) return e;
					var i = o.parseURL(e);
					if (!i) throw Error("Error trying to parse base URL.");
					return i.path = o.normalizePath(i.path), o.buildURLFromParts(i);
				}
				var a = o.parseURL(t);
				if (!a) throw Error("Error trying to parse relative URL.");
				if (a.scheme) return n.alwaysNormalize ? (a.path = o.normalizePath(a.path), o.buildURLFromParts(a)) : t;
				var s = o.parseURL(e);
				if (!s) throw Error("Error trying to parse base URL.");
				if (!s.netLoc && s.path && s.path[0] !== "/") {
					var c = r.exec(s.path);
					s.netLoc = c[1], s.path = c[2];
				}
				s.netLoc && !s.path && (s.path = "/");
				var l = {
					scheme: s.scheme,
					netLoc: a.netLoc,
					path: null,
					params: a.params,
					query: a.query,
					fragment: a.fragment
				};
				if (!a.netLoc && (l.netLoc = s.netLoc, a.path[0] !== "/")) {
					if (!a.path) l.path = s.path, a.params || (l.params = s.params, a.query || (l.query = s.query));
					else {
						var u = s.path, d = u.substring(0, u.lastIndexOf("/") + 1) + a.path;
						l.path = o.normalizePath(d);
					}
				}
				return l.path === null && (l.path = n.alwaysNormalize ? o.normalizePath(a.path) : a.path), o.buildURLFromParts(l);
			},
			parseURL: function(e) {
				var t = n.exec(e);
				return t ? {
					scheme: t[1] || "",
					netLoc: t[2] || "",
					path: t[3] || "",
					params: t[4] || "",
					query: t[5] || "",
					fragment: t[6] || ""
				} : null;
			},
			normalizePath: function(e) {
				for (e = e.split("").reverse().join("").replace(i, ""); e.length !== (e = e.replace(a, "")).length;);
				return e.split("").reverse().join("");
			},
			buildURLFromParts: function(e) {
				return e.scheme + e.netLoc + e.path + e.params + e.query + e.fragment;
			}
		};
		e.exports = o;
	})();
})(ln)), ln.exports), fn = class {
	constructor() {
		this.aborted = !1, this.loaded = 0, this.retry = 0, this.total = 0, this.chunkCount = 0, this.bwEstimate = 0, this.loading = {
			start: 0,
			first: 0,
			end: 0
		}, this.parsing = {
			start: 0,
			end: 0
		}, this.buffering = {
			start: 0,
			first: 0,
			end: 0
		};
	}
}, H = /*#__PURE__*/ function(e) {
	return e.MANIFEST = "manifest", e.LEVEL = "level", e.AUDIO_TRACK = "audioTrack", e.SUBTITLE_TRACK = "subtitleTrack", e.MEDIA_FRAGMENT = "media-fragment", e.KEY = "key", e.STEERING_MANIFEST = "steering-manifest", e.SERVER_CERTIFICATE = "server-certificate", e.INTERSTITIAL_ASSET_LIST = "interstitial-asset-list", e;
}({}), U = /*#__PURE__*/ function(e) {
	return e.MAIN = "main", e.AUDIO = "audio", e.SUBTITLE = "subtitle", e;
}({}), W = {
	AUDIO: "audio",
	VIDEO: "video",
	AUDIOVIDEO: "audiovideo"
}, pn = class {
	constructor(e) {
		this._byteRange = null, this._url = null, this._stats = null, this._streams = null, this.base = void 0, this.relurl = void 0, typeof e == "string" && (e = { url: e }), this.base = e, nr(this, "stats");
	}
	setByteRange(e, t) {
		let n = e.split("@", 2), r;
		r = n.length === 1 ? t?.byteRangeEndOffset || 0 : parseInt(n[1]), this._byteRange = [r, parseInt(n[0]) + r];
	}
	get baseurl() {
		return this.base.url;
	}
	get byteRange() {
		return this._byteRange === null ? [] : this._byteRange;
	}
	get byteRangeStartOffset() {
		return this.byteRange[0];
	}
	get byteRangeEndOffset() {
		return this.byteRange[1];
	}
	get elementaryStreams() {
		return this._streams === null && (this._streams = {
			[W.AUDIO]: null,
			[W.VIDEO]: null,
			[W.AUDIOVIDEO]: null
		}), this._streams;
	}
	set elementaryStreams(e) {
		this._streams = e;
	}
	get hasStats() {
		return this._stats !== null;
	}
	get hasStreams() {
		return this._streams !== null;
	}
	get stats() {
		return this._stats === null && (this._stats = new fn()), this._stats;
	}
	set stats(e) {
		this._stats = e;
	}
	get url() {
		return !this._url && this.relurl && (this._url = dn.buildAbsoluteURL(this.baseurl, this.relurl, { alwaysNormalize: !0 })), this._url || "";
	}
	set url(e) {
		this._url = e;
	}
	clearElementaryStreamInfo() {
		let { elementaryStreams: e } = this;
		e[W.AUDIO] = null, e[W.VIDEO] = null, e[W.AUDIOVIDEO] = null, this.url = null;
	}
};
function mn(e) {
	return e.sn !== "initSegment";
}
function hn(e, t) {
	return e.sn === t?.sn && e.level === t.level;
}
function gn(e, t) {
	return e.sn === t?.sn && e.level === t.level && e.cc === t.cc;
}
var _n = class extends pn {
	constructor(e, t) {
		super(t), this._decryptdata = null, this._programDateTime = null, this._ref = null, this._bitrate = void 0, this.rawProgramDateTime = null, this.tagList = [], this.duration = 0, this.sn = 0, this.levelkeys = void 0, this.type = void 0, this.loader = null, this.keyLoader = null, this.level = -1, this.cc = 0, this.startPTS = void 0, this.endPTS = void 0, this.startDTS = void 0, this.endDTS = void 0, this.start = 0, this.playlistOffset = 0, this.deltaPTS = void 0, this.maxStartPTS = void 0, this.minEndPTS = void 0, this.data = void 0, this.bitrateTest = !1, this.title = null, this.initSegment = null, this.endList = void 0, this.gap = void 0, this.urlId = 0, this.type = e;
	}
	get byteLength() {
		if (this.hasStats) {
			let e = this.stats.total;
			if (e) return e;
		}
		if (this.byteRange.length) {
			let e = this.byteRange[0], t = this.byteRange[1];
			if (R(e) && R(t)) return t - e;
		}
		return null;
	}
	get bitrate() {
		return this.byteLength ? this.byteLength * 8 / this.duration : this._bitrate ? this._bitrate : null;
	}
	set bitrate(e) {
		this._bitrate = e;
	}
	get decryptdata() {
		var e;
		let { levelkeys: t } = this;
		if (!t || t.NONE) return null;
		if (t.identity) this._decryptdata ||= t.identity.getDecryptData(this.sn);
		else if (!((e = this._decryptdata) != null && e.keyId)) {
			let e = Object.keys(t);
			if (e.length === 1) {
				let n = this._decryptdata = t[e[0]] || null;
				n && (this._decryptdata = n.getDecryptData(this.sn, t));
			}
		}
		return this._decryptdata;
	}
	get end() {
		return this.start + this.duration;
	}
	get endProgramDateTime() {
		if (this.programDateTime === null) return null;
		let e = R(this.duration) ? this.duration : 0;
		return this.programDateTime + e * 1e3;
	}
	get encrypted() {
		var e;
		if ((e = this._decryptdata) != null && e.encrypted) return !0;
		if (this.levelkeys) {
			var t;
			let e = Object.keys(this.levelkeys), n = e.length;
			if (n > 1 || n === 1 && (t = this.levelkeys[e[0]]) != null && t.encrypted) return !0;
		}
		return !1;
	}
	get programDateTime() {
		return this._programDateTime === null && this.rawProgramDateTime && (this.programDateTime = Date.parse(this.rawProgramDateTime)), this._programDateTime;
	}
	set programDateTime(e) {
		this._programDateTime = R(e) ? e : this.rawProgramDateTime = null;
	}
	get ref() {
		return mn(this) ? (this._ref ||= {
			base: this.base,
			start: this.start,
			duration: this.duration,
			sn: this.sn,
			programDateTime: this.programDateTime
		}, this._ref) : null;
	}
	addStart(e) {
		this.setStart(this.start + e);
	}
	setStart(e) {
		this.start = e, this._ref && (this._ref.start = e);
	}
	setDuration(e) {
		this.duration = e, this._ref && (this._ref.duration = e);
	}
	setKeyFormat(e) {
		let t = this.levelkeys;
		if (t) {
			var n;
			let r = t[e];
			r && !((n = this._decryptdata) != null && n.keyId) && (this._decryptdata = r.getDecryptData(this.sn, t));
		}
	}
	abortRequests() {
		var e, t;
		(e = this.loader) == null || e.abort(), (t = this.keyLoader) == null || t.abort();
	}
	setElementaryStreamInfo(e, t, n, r, i, a = !1) {
		let { elementaryStreams: o } = this, s = o[e];
		s ? (s.startPTS = Math.min(s.startPTS, t), s.endPTS = Math.max(s.endPTS, n), s.startDTS = Math.min(s.startDTS, r), s.endDTS = Math.max(s.endDTS, i)) : o[e] = {
			startPTS: t,
			endPTS: n,
			startDTS: r,
			endDTS: i,
			partial: a
		};
	}
}, er = class extends pn {
	constructor(e, t, n, r, i) {
		super(n), this.fragOffset = 0, this.duration = 0, this.independent = !1, this.relurl = void 0, this.fragment = void 0, this.index = void 0, this.gap = !1, this.duration = e.decimalFloatingPoint("DURATION"), this.gap = e.bool("GAP"), this.independent = e.bool("INDEPENDENT"), this.relurl = e.enumeratedString("URI"), this.fragment = t, this.index = r;
		let a = e.enumeratedString("BYTERANGE");
		a && this.setByteRange(a, i), i && (this.fragOffset = i.fragOffset + i.duration);
	}
	get start() {
		return this.fragment.start + this.fragOffset;
	}
	get end() {
		return this.start + this.duration;
	}
	get loaded() {
		let { elementaryStreams: e } = this;
		return !!(e.audio || e.video || e.audiovideo || this.fragment.type === U.SUBTITLE && this.stats.loading.end > 0);
	}
};
function tr(e, t) {
	let n = Object.getPrototypeOf(e);
	if (n) return Object.getOwnPropertyDescriptor(n, t) || tr(n, t);
}
function nr(e, t) {
	let n = tr(e, t);
	n && (n.enumerable = !0, Object.defineProperty(e, t, n));
}
function rr(e, t, n) {
	return (t = function(e) {
		var t = or(e, "string");
		return typeof t == "symbol" ? t : t + "";
	}(t)) in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
function G() {
	return (G = Object.assign ? Object.assign.bind() : function(e) {
		for (var t = 1; t < arguments.length; t++) {
			var n = arguments[t];
			for (var r in n) ({}).hasOwnProperty.call(n, r) && (e[r] = n[r]);
		}
		return e;
	}).apply(null, arguments);
}
function ir(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function ar(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? ir(Object(n), !0).forEach(function(t) {
			rr(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : ir(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
function or(e, t) {
	if (typeof e != "object" || !e) return e;
	var n;
	if (typeof Symbol < "u" && (n = e[Symbol.toPrimitive]) !== void 0) {
		var r = n.call(e, t);
		if (typeof r != "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
function sr(e) {
	switch (e.details) {
		case B.FRAG_LOAD_TIMEOUT:
		case B.KEY_LOAD_TIMEOUT:
		case B.LEVEL_LOAD_TIMEOUT:
		case B.MANIFEST_LOAD_TIMEOUT:
		case B.AUDIO_TRACK_LOAD_TIMEOUT:
		case B.SUBTITLE_TRACK_LOAD_TIMEOUT:
		case B.ASSET_LIST_LOAD_TIMEOUT: return !0;
	}
	return !1;
}
function cr(e) {
	return e.details.startsWith("key");
}
function lr(e) {
	return cr(e) && !!e.frag && !e.frag.decryptdata;
}
function ur(e, t) {
	let n = sr(t);
	return e.default[`${n ? "timeout" : "error"}Retry`];
}
function dr(e, t) {
	let n = e.backoff === "linear" ? 1 : 2 ** t;
	return Math.min(n * e.retryDelayMs, e.maxRetryDelayMs);
}
function fr(e) {
	return ar(ar({}, e), {
		errorRetry: null,
		timeoutRetry: null
	});
}
function pr(e, t, n, r) {
	if (!e) return !1;
	let i = r?.code, a = t < e.maxNumRetry && (mr(i) || !!i && (i < 400 || i > 499) || !!n);
	return e.shouldRetry ? e.shouldRetry(e, t, n, r, a) : a;
}
function mr(e) {
	return e === 0 && navigator.onLine === !1;
}
function hr(e, t) {
	return t > 0 && e.loadError > 0 && e.loadErrorTime !== 0 && self.performance.now() - e.loadErrorTime > t;
}
var gr = class {
	constructor(e, t = 0, n = 0) {
		this.halfLife = void 0, this.alpha_ = void 0, this.estimate_ = void 0, this.totalWeight_ = void 0, this.halfLife = e, this.alpha_ = e ? Math.exp(Math.log(.5) / e) : 0, this.estimate_ = t, this.totalWeight_ = n;
	}
	sample(e, t) {
		let n = this.alpha_ ** +e;
		this.estimate_ = t * (1 - n) + n * this.estimate_, this.totalWeight_ += e;
	}
	getTotalWeight() {
		return this.totalWeight_;
	}
	getEstimate() {
		if (this.alpha_) {
			let e = 1 - this.alpha_ ** +this.totalWeight_;
			if (e) return this.estimate_ / e;
		}
		return this.estimate_;
	}
}, _r = class {
	constructor(e, t, n, r = 100) {
		this.defaultEstimate_ = void 0, this.minWeight_ = void 0, this.minDelayMs_ = void 0, this.slow_ = void 0, this.fast_ = void 0, this.defaultTTFB_ = void 0, this.ttfb_ = void 0, this.defaultEstimate_ = n, this.minWeight_ = .001, this.minDelayMs_ = 50, this.slow_ = new gr(e), this.fast_ = new gr(t), this.defaultTTFB_ = r, this.ttfb_ = new gr(e);
	}
	update(e, t) {
		let { slow_: n, fast_: r, ttfb_: i } = this;
		n.halfLife !== e && (this.slow_ = new gr(e, n.getEstimate(), n.getTotalWeight())), r.halfLife !== t && (this.fast_ = new gr(t, r.getEstimate(), r.getTotalWeight())), i.halfLife !== e && (this.ttfb_ = new gr(e, i.getEstimate(), i.getTotalWeight()));
	}
	sample(e, t) {
		if (t <= 0) return;
		let n = Math.min(this.minDelayMs_, t / 1e5), r = 8 * t, i = Math.max(e, n) / 1e3, a = r / i;
		this.fast_.sample(i, a), this.slow_.sample(i, a);
	}
	sampleTTFB(e) {
		let t = e / 1e3, n = Math.sqrt(2) * Math.exp(-(t ** 2) / 2);
		this.ttfb_.sample(n, Math.max(e, 5));
	}
	canEstimate() {
		return this.fast_.getTotalWeight() >= this.minWeight_;
	}
	getEstimate() {
		return this.canEstimate() ? Math.min(this.fast_.getEstimate(), this.slow_.getEstimate()) : this.defaultEstimate_;
	}
	getEstimateTTFB() {
		return this.ttfb_.getTotalWeight() >= this.minWeight_ ? this.ttfb_.getEstimate() : this.defaultTTFB_;
	}
	get defaultEstimate() {
		return this.defaultEstimate_;
	}
	destroy() {}
}, ei = class {
	constructor(e, t) {
		this.trace = void 0, this.debug = void 0, this.log = void 0, this.warn = void 0, this.info = void 0, this.error = void 0;
		let n = `[${e}]:`;
		this.trace = ti, this.debug = t.debug.bind(null, n), this.log = t.log.bind(null, n), this.warn = t.warn.bind(null, n), this.info = t.info.bind(null, n), this.error = t.error.bind(null, n);
	}
}, ti = function() {}, ni = {
	trace: ti,
	debug: ti,
	log: ti,
	warn: ti,
	info: ti,
	error: ti
};
function ri() {
	return G({}, ni);
}
function ii(e, t, n) {
	return t[e] ? t[e].bind(t) : function(e, t) {
		let n = self.console[e];
		return n ? n.bind(self.console, `${t ? "[" + t + "] " : ""}[${e}] >`) : ti;
	}(e, n);
}
var ai = ri();
function oi(e, t, n) {
	let r = ri();
	if (typeof console == "object" && e === !0 || typeof e == "object") {
		let i = [
			"debug",
			"log",
			"info",
			"warn",
			"error"
		];
		i.forEach((t) => {
			r[t] = ii(t, e, n);
		});
		try {
			r.log(`Debug logs enabled for "${t}" in hls.js version 1.7.5`);
		} catch {
			return ri();
		}
		i.forEach((t) => {
			ai[t] = ii(t, e);
		});
	} else G(ai, r);
	return r;
}
var K = ai, si, ci, li = ci ? si : (ci = 1, si = {}), ui = /*@__PURE__*/ cn(li);
function di(e = !0) {
	if (typeof self < "u") return (e || !self.MediaSource) && self.ManagedMediaSource || self.MediaSource || self.WebKitMediaSource;
}
function fi(e) {
	return typeof self < "u" && e === self.ManagedMediaSource;
}
function pi(e, t) {
	let n = Object.keys(e), r = Object.keys(t), i = n.length, a = r.length;
	return !i || !a || i === a && !n.some((e) => r.indexOf(e) === -1);
}
function mi(e) {
	return e instanceof ArrayBuffer || typeof SharedArrayBuffer < "u" && e instanceof SharedArrayBuffer;
}
var hi = "utf-16", gi = "utf-16be", _i = "utf-16le", ea = "utf-8";
function ta(e, t = {}) {
	let n;
	n = mi(e) ? new DataView(e) : new DataView(e.buffer, e.byteOffset, e.byteLength);
	let r = 0, { encoding: i } = t;
	if (!i) {
		let e = n.getUint8(0), t = n.getUint8(1);
		e == 239 && t == 187 && n.getUint8(2) == 191 ? (i = ea, r = 3) : e == 254 && t == 255 ? (i = gi, r = 2) : e == 255 && t == 254 ? (i = _i, r = 2) : i = ea;
	}
	if (typeof TextDecoder < "u") return new TextDecoder(i).decode(n);
	let { byteLength: a } = n, o = i !== gi, s = "", c;
	for (; r < a;) {
		switch (i) {
			case ea:
				if ((c = n.getUint8(r)) < 128) r++;
				else if (c >= 194 && c <= 223) {
					if (r + 1 < a) {
						let e = n.getUint8(r + 1);
						e >= 128 && e <= 191 ? (c = (c & 31) << 6 | e & 63, r += 2) : r++;
					} else r++;
				} else if (c >= 224 && c <= 239) {
					if (r + 2 <= a - 1) {
						let e = n.getUint8(r + 1), t = n.getUint8(r + 2);
						e >= 128 && e <= 191 && t >= 128 && t <= 191 ? (c = (c & 15) << 12 | (e & 63) << 6 | t & 63, r += 3) : r++;
					} else r++;
				} else if (c >= 240 && c <= 244) {
					if (r + 3 <= a - 1) {
						let e = n.getUint8(r + 1), t = n.getUint8(r + 2), i = n.getUint8(r + 3);
						e >= 128 && e <= 191 && t >= 128 && t <= 191 && i >= 128 && i <= 191 ? (c = (c & 7) << 18 | (e & 63) << 12 | (t & 63) << 6 | i & 63, r += 4) : r++;
					} else r++;
				} else r++;
				break;
			case gi:
			case hi:
			case _i: c = n.getUint16(r, o), r += 2;
		}
		s += String.fromCodePoint(c);
	}
	return s;
}
function na() {
	try {
		return crypto.randomUUID();
	} catch {
		try {
			let e = URL.createObjectURL(new Blob()), t = e.toString();
			return URL.revokeObjectURL(e), t.slice(t.lastIndexOf("/") + 1);
		} catch {
			let e = (/* @__PURE__ */ new Date()).getTime();
			return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (t) => {
				let n = (e + Math.random() * 16) % 16 | 0;
				return e = Math.floor(e / 16), (t == "x" ? n : n & 3 | 8).toString(16);
			});
		}
	}
}
function ra(e, t) {
	return t + 10 <= e.length && e[t] === 73 && e[t + 1] === 68 && e[t + 2] === 51 && e[t + 3] < 255 && e[t + 4] < 255 && e[t + 6] < 128 && e[t + 7] < 128 && e[t + 8] < 128 && e[t + 9] < 128;
}
function ia(e, t) {
	let n = 0;
	return n = (e[t] & 127) << 21, n |= (e[t + 1] & 127) << 14, n |= (e[t + 2] & 127) << 7, n |= e[t + 3] & 127;
}
function aa(e, t) {
	return ra(e, t) && ia(e, t + 6) + 10 <= e.length - t;
}
function oa(e, t) {
	return t + 10 <= e.length && e[t] === 51 && e[t + 1] === 68 && e[t + 2] === 73 && e[t + 3] < 255 && e[t + 4] < 255 && e[t + 6] < 128 && e[t + 7] < 128 && e[t + 8] < 128 && e[t + 9] < 128;
}
function sa(e, t) {
	let n = t, r = 0;
	for (; ra(e, t);) {
		r += 10;
		let n = ia(e, t + 6);
		r += n, oa(e, t + 10) && (r += 10), t += r;
	}
	if (r > 0) return e.subarray(n, n + r);
}
function ca(e, t = 0, n = 1e400) {
	return la(e, t, n, Uint8Array);
}
function la(e, t, n, r) {
	let i = mi(e) ? e : e.buffer, a = 1;
	"BYTES_PER_ELEMENT" in r && (a = r.BYTES_PER_ELEMENT);
	let o = e && mi(e.buffer) && e.byteLength !== void 0 && e.byteOffset !== void 0 ? e.byteOffset : 0, s = (o + e.byteLength) / a, c = (o + t) / a, l = Math.floor(Math.max(0, Math.min(c, s)));
	return new r(i, l, Math.floor(Math.min(l + Math.max(n, 0), s)) - l);
}
function ua(e, t = !1) {
	let n = t ? e.indexOf(0) : e.length, r = ta(new DataView(e.buffer, e.byteOffset, n), { encoding: ea });
	return t ? r : r.replace(/\0/g, "");
}
function da(e) {
	var t;
	let n = {
		key: e.type,
		description: "",
		data: "",
		mimeType: null,
		pictureType: null
	};
	if (e.size < 2) return;
	if (e.data[0] !== 3) {
		console.log("Ignore frame with unrecognized character encoding");
		return;
	}
	let r = e.data.subarray(1).indexOf(0);
	if (r === -1) return;
	let i = ua(ca(e.data, 1, r)), a = e.data[2 + r], o = e.data.subarray(3 + r).indexOf(0);
	if (o === -1) return;
	let s = ua(ca(e.data, 3 + r, o)), c;
	return c = i === "-->" ? ua(ca(e.data, 4 + r + o)) : (t = e.data.subarray(4 + r + o), mi(t) ? t : t.byteOffset == 0 && t.byteLength == t.buffer.byteLength ? t.buffer : new Uint8Array(t).buffer), n.mimeType = i, n.pictureType = a, n.description = s, n.data = c, n;
}
function fa(e) {
	if (e.size < 2) return;
	let t = ua(e.data, !0), n = new Uint8Array(e.data.subarray(t.length + 1));
	return {
		key: e.type,
		info: t,
		data: n.buffer
	};
}
function pa(e) {
	if (e.size < 2) return;
	if (e.type === "TXXX") {
		let t = 1, { data: n } = e, r = ua(n.subarray(t), !0);
		t += r.length + 1;
		let i = ua(n.subarray(t));
		return {
			key: e.type,
			info: r,
			data: i
		};
	}
	let t = ua(e.data.subarray(1));
	return {
		key: e.type,
		info: "",
		data: t
	};
}
function ma(e) {
	if (e.type === "WXXX") {
		if (e.size < 2) return;
		let t = 1, n = ua(e.data.subarray(t), !0);
		t += n.length + 1;
		let r = ua(e.data.subarray(t));
		return {
			key: e.type,
			info: n,
			data: r
		};
	}
	let t = ua(e.data);
	return {
		key: e.type,
		info: "",
		data: t
	};
}
function ha(e) {
	return e.type === "PRIV" ? fa(e) : e.type[0] === "W" ? ma(e) : e.type === "APIC" ? da(e) : pa(e);
}
function ga(e) {
	let t = String.fromCharCode(e[0], e[1], e[2], e[3]), n = ia(e, 4);
	return {
		type: t,
		size: n,
		data: e.subarray(10, 10 + n)
	};
}
var _a = 10, eo = 10;
function to(e) {
	let t = 0, n = [];
	for (; ra(e, t);) {
		let r = ia(e, t + 6);
		e[t + 5] >> 6 & 1 && (t += _a), t += _a;
		let i = t + r;
		for (; t + eo < i;) {
			let r = ga(e.subarray(t)), i = ha(r);
			i && n.push(i), t += r.size + _a;
		}
		oa(e, t) && (t += _a);
	}
	return n;
}
function no(e) {
	return e && e.key === "PRIV" && e.info === "com.apple.streaming.transportStreamTimestamp";
}
function ro(e) {
	if (e.data.byteLength === 8) {
		let t = new Uint8Array(e.data), n = t[3] & 1, r = (t[4] << 23) + (t[5] << 15) + (t[6] << 7) + t[7];
		return r /= 45, n && (r += 47721858.84), Math.round(r);
	}
}
function io(e) {
	let t = to(e);
	for (let e of t) if (no(e)) return ro(e);
}
function ao(e) {
	let t = "";
	for (let n = 0; n < e.length; n++) {
		let r = e[n].toString(16);
		r.length < 2 && (r = "0" + r), t += r;
	}
	return t;
}
function oo(e) {
	return Uint8Array.from(e.replace(/^0x/, "").replace(/([\da-fA-F]{2}) ?/g, "0x$1 ").replace(/ +$/, "").split(" ")).buffer;
}
function so(e) {
	return String.fromCharCode.apply(null, e);
}
var co = 2 ** 32 - 1, q = {
	avc1: 0x61766331,
	avcC: 0x61766343,
	hvc1: 0x68766331,
	hvcC: 0x68766343,
	btrt: 0x62747274,
	dinf: 0x64696e66,
	dref: 0x64726566,
	esds: 0x65736473,
	free: 0x66726565,
	ftyp: 0x66747970,
	hdlr: 0x68646c72,
	mdat: 0x6d646174,
	mdhd: 0x6d646864,
	mdia: 0x6d646961,
	mfhd: 0x6d666864,
	minf: 0x6d696e66,
	moof: 0x6d6f6f66,
	moov: 0x6d6f6f76,
	mp4a: 0x6d703461,
	".mp3": 778924083,
	dac3: 0x64616333,
	"ac-3": 0x61632d33,
	mvex: 0x6d766578,
	mvhd: 0x6d766864,
	pasp: 0x70617370,
	sdtp: 0x73647470,
	stbl: 0x7374626c,
	stco: 0x7374636f,
	stsc: 0x73747363,
	stsd: 0x73747364,
	stsz: 0x7374737a,
	stts: 0x73747473,
	tfdt: 0x74666474,
	tfhd: 0x74666864,
	traf: 0x74726166,
	trak: 0x7472616b,
	trun: 0x7472756e,
	trex: 0x74726578,
	tkhd: 0x746b6864,
	vmhd: 0x766d6864,
	smhd: 0x736d6864
}, lo = {
	video: 1,
	audio: 2,
	id3: 3,
	text: 4
};
function uo(e, t) {
	let n = e[t] << 8 | e[t + 1];
	return n < 0 ? 65536 + n : n;
}
function J(e, t) {
	let n = e[t] << 24 | e[t + 1] << 16 | e[t + 2] << 8 | e[t + 3];
	return n < 0 ? 4294967296 + n : n;
}
function fo(e, t) {
	let n = J(e, t);
	return n *= 2 ** 32, n += J(e, t + 4);
}
function po(e, t) {
	let n = "";
	for (let r = t; r < e.length; r++) if (n += String.fromCharCode(e[r]), e[r] === 0) return n;
	return null;
}
function mo(e, t) {
	return e[t] << 24 | e[t + 1] << 16 | e[t + 2] << 8 | e[t + 3];
}
function ho(e, t, n) {
	e[t] = n >> 24, e[t + 1] = n >> 16 & 255, e[t + 2] = n >> 8 & 255, e[t + 3] = n & 255;
}
function go(e, t) {
	let n = e.byteLength;
	for (let r = 0; r < n;) {
		let i = J(e, r);
		if (i > 8 && J(e, r + 4) === q[t]) return !0;
		r = i > 1 ? r + i : n;
	}
	return !1;
}
function Y(e, t) {
	let n = [];
	return t.length && _o(e, t, 0, 0, e.byteLength, n), n;
}
function _o(e, t, n, r, i, a) {
	let o = t[n];
	if (o?.length !== 4) return;
	let s = o.charCodeAt(0), c = o.charCodeAt(1), l = o.charCodeAt(2), u = o.charCodeAt(3), d = t.length - 1;
	for (let o = r; o < i;) {
		let r = o + 8 <= i, f = o + 4 <= i ? e[o] * 16777216 + (e[o + 1] << 16 | e[o + 2] << 8 | e[o + 3]) : J(e, o), p = f > 1 ? o + f : i;
		if (r && e[o + 4] === s && e[o + 5] === c && e[o + 6] === l && e[o + 7] === u) {
			let r = Math.min(p, i);
			n === d ? a.push(e.subarray(o + 8, r)) : _o(e, t, n + 1, o + 8, r, a);
		}
		o = p;
	}
}
function es(e) {
	let t = [], n = e[0], r = 8, i = J(e, r);
	r += 4;
	let a = 0, o = 0;
	n === 0 ? (a = J(e, r), o = J(e, r + 4), r += 8) : (a = fo(e, r), o = fo(e, r + 8), r += 16), r += 2;
	let s = e.length + o, c = uo(e, r);
	r += 2;
	for (let n = 0; n < c; n++) {
		let n = r, a = J(e, n);
		n += 4;
		let o = a & 0x7fffffff;
		if ((a & 0x80000000) >>> 31 == 1) return K.warn("SIDX has hierarchical references (not supported)"), null;
		let c = J(e, n);
		n += 4, t.push({
			referenceSize: o,
			subsegmentDuration: c,
			info: {
				duration: c / i,
				start: s,
				end: s + o - 1
			}
		}), s += o, r = n += 4;
	}
	return {
		earliestPresentationTime: a,
		timescale: i,
		version: n,
		referencesCount: c,
		references: t
	};
}
function ts(e) {
	let t = [], n = Y(e, ["moov", "trak"]);
	for (let e = 0; e < n.length; e++) {
		let r = n[e], i = Y(r, ["tkhd"])[0];
		if (i) {
			let e = i[0], n = J(i, e === 0 ? 12 : 20), a = Y(r, ["mdia", "mdhd"])[0];
			if (a) {
				e = a[0];
				let i = J(a, e === 0 ? 12 : 20), o = Y(r, ["mdia", "hdlr"])[0];
				if (o) {
					let e = so(o.subarray(8, 12)), a = {
						soun: W.AUDIO,
						vide: W.VIDEO
					}[e], s = ns(Y(r, [
						"mdia",
						"minf",
						"stbl",
						"stsd"
					])[0]);
					a ? (t[n] = {
						timescale: i,
						type: a,
						stsd: s
					}, t[a] = ar({
						timescale: i,
						id: n
					}, s)) : t[n] = {
						timescale: i,
						type: e,
						stsd: s
					};
				}
			}
		}
	}
	return Y(e, [
		"moov",
		"mvex",
		"trex"
	]).forEach((e) => {
		let n = J(e, 4), r = t[n];
		r && (r.default = {
			duration: J(e, 12),
			sampleSize: J(e, 16),
			flags: J(e, 20)
		});
	}), t;
}
function ns(e) {
	let t = e.subarray(8), n = t.subarray(86), r = so(t.subarray(4, 8)), i = r, a, o = r === "enca" || r === "encv";
	o && Y(Y(t, [r])[0].subarray(r === "enca" ? 28 : 78), ["sinf"]).forEach((e) => {
		let t = Y(e, ["schm"])[0];
		if (t) {
			let n = so(t.subarray(4, 8));
			if (n === "cbcs" || n === "cenc") {
				let t = Y(e, ["frma"])[0];
				t && (i = so(t));
			}
		}
	});
	let s = i;
	switch (i) {
		case "avc1":
		case "avc2":
		case "avc3":
		case "avc4": {
			let e = Y(n, ["avcC"])[0];
			e && e.length > 3 && (i += "." + os(e[1]) + os(e[2]) + os(e[3]), a = rs(s === "avc1" ? "dva1" : "dvav", n));
			break;
		}
		case "mp4a": {
			let e = Y(Y(t, [r])[0].subarray(28), ["esds"])[0];
			if (e && e.length > 7) {
				let t = 4;
				if (e[t++] !== 3) break;
				t = as(e, t), t += 2;
				let n = e[t++];
				if (n & 128 && (t += 2), n & 64 && (t += e[t++]), e[t++] !== 4) break;
				t = as(e, t);
				let r = e[t++];
				if (r === 64) i += "." + os(r);
				else break;
				if (t += 12, e[t++] !== 5) break;
				t = as(e, t);
				let a = e[t++], o = (a & 248) >> 3;
				o === 31 && (o += 1 + ((a & 7) << 3) + ((e[t] & 224) >> 5)), i += "." + o;
			}
			break;
		}
		case "hvc1":
		case "hev1": {
			let e = Y(n, ["hvcC"])[0];
			if (e && e.length > 12) {
				let t = e[1], n = [
					"",
					"A",
					"B",
					"C"
				][t >> 6], r = t & 31, a = J(e, 2), o = (t & 32) >> 5 ? "H" : "L", s = e[12], c = e.subarray(6, 12);
				i += "." + n + r, i += "." + is(a).toString(16).toUpperCase(), i += "." + o + s;
				let l = "";
				for (let e = c.length; e--;) {
					let t = c[e];
					(t || l) && (l = "." + t.toString(16).toUpperCase() + l);
				}
				i += l;
			}
			a = rs(s == "hev1" ? "dvhe" : "dvh1", n);
			break;
		}
		case "dvh1":
		case "dvhe":
		case "dvav":
		case "dva1":
		case "dav1":
			i = rs(i, n) || i;
			break;
		case "vp09": {
			let e = Y(n, ["vpcC"])[0];
			if (e && e.length > 6) {
				let t = e[4], n = e[5], r = e[6] >> 4 & 15;
				i += "." + ss(t) + "." + ss(n) + "." + ss(r);
			}
			break;
		}
		case "av01": {
			let e = Y(n, ["av1C"])[0];
			if (e && e.length > 2) {
				let t = e[1] >>> 5, r = e[1] & 31, o = e[2] >>> 7 ? "H" : "M", s = (e[2] & 64) >> 6, c = (e[2] & 32) >> 5, l = t === 2 && s ? c ? 12 : 10 : s ? 10 : 8, u = (e[2] & 16) >> 4, d = (e[2] & 8) >> 3, f = (e[2] & 4) >> 2, p = e[2] & 3;
				i += "." + t + "." + ss(r) + o + "." + ss(l) + "." + u + "." + d + f + p + "." + ss(1) + "." + ss(1) + "." + ss(1) + ".0", a = rs("dav1", n);
			}
		}
	}
	return {
		codec: i,
		encrypted: o,
		supplemental: a
	};
}
function rs(e, t) {
	let n = Y(t, ["dvvC"]), r = n.length ? n[0] : Y(t, ["dvcC"])[0];
	if (r) {
		let t = r[2] >> 1 & 127, n = r[2] << 5 & 32 | r[3] >> 3 & 31;
		return e + "." + ss(t) + "." + ss(n);
	}
}
function is(e) {
	let t = 0;
	for (let n = 0; n < 32; n++) t |= (e >> n & 1) << 31 - n;
	return t >>> 0;
}
function as(e, t) {
	let n = t + 5;
	for (; e[t++] & 128 && t < n;);
	return t;
}
function os(e) {
	return ("0" + e.toString(16).toUpperCase()).slice(-2);
}
function ss(e) {
	return (e < 10 ? "0" : "") + e;
}
function cs(e, t) {
	if (!e || !t) return;
	let n = t.keyId;
	n?.byteLength === 16 && t.isCommonEncryption && us(e, (e, t) => {
		let r = e.subarray(8, 24);
		r.some((e) => e !== 0) || (K.log(`[eme] Patching keyId in 'enc${t ? "a" : "v"}>sinf>>tenc' box: ${ao(r)} -> ${ao(n)}`), e.set(n, 8));
	});
}
function ls(e) {
	let t = [];
	return us(e, (e) => t.push(e.subarray(8, 24))), t;
}
function us(e, t) {
	Y(e, ["moov", "trak"]).forEach((e) => {
		let n = Y(e, [
			"mdia",
			"minf",
			"stbl",
			"stsd"
		])[0];
		if (!n) return;
		let r = n.subarray(8), i = Y(r, ["enca"]), a = i.length > 0;
		a || (i = Y(r, ["encv"])), i.forEach((e) => {
			Y(a ? e.subarray(28) : e.subarray(78), ["sinf"]).forEach((e) => {
				let n = ds(e);
				n && t(n, a);
			});
		});
	});
}
function ds(e) {
	let t = Y(e, ["schm"])[0];
	if (t) {
		let n = so(t.subarray(4, 8));
		if (n === "cbcs" || n === "cenc") {
			let t = Y(e, ["schi", "tenc"])[0];
			if (t) return t;
		}
	}
}
var fs;
function ps(e) {
	return typeof TextDecoder > "u" ? ua(e) : (fs ||= new TextDecoder("utf-8")).decode(e).replace(/\0/g, "");
}
function ms(e) {
	let t = e.byteLength, n = [];
	for (let r = 0; r < t;) {
		let i = r + 8 <= t, a = r + 4 <= t ? e[r] * 16777216 + (e[r + 1] << 16 | e[r + 2] << 8 | e[r + 3]) : J(e, r), o = a > 1 ? r + a : t;
		if (i && e[r + 4] === 109 && e[r + 5] === 111 && e[r + 6] === 111 && e[r + 7] === 102) {
			let i = Math.min(o, t);
			for (let t = r + 8; t < i;) {
				let a = t + 8 <= i, o = t + 4 <= i ? e[t] * 16777216 + (e[t + 1] << 16 | e[t + 2] << 8 | e[t + 3]) : J(e, t), s = o > 1 ? t + o : i;
				if (a && e[t + 4] === 116 && e[t + 5] === 114 && e[t + 6] === 97 && e[t + 7] === 102) {
					let a = Math.min(s, i), o, c, l = [];
					for (let n = t + 8; n < a;) {
						let t = n + 8 <= a, r = n + 4 <= a ? e[n] * 16777216 + (e[n + 1] << 16 | e[n + 2] << 8 | e[n + 3]) : J(e, n), i = r > 1 ? n + r : a;
						if (t && e[n + 4] === 116) {
							let t = Math.min(i, a);
							e[n + 5] === 102 && e[n + 6] === 104 && e[n + 7] === 100 ? c ||= e.subarray(n + 8, t) : e[n + 5] === 102 && e[n + 6] === 100 && e[n + 7] === 116 ? o ||= e.subarray(n + 8, t) : e[n + 5] === 114 && e[n + 6] === 117 && e[n + 7] === 110 && l.push(e.subarray(n + 8, t));
						}
						n = i;
					}
					n.push({
						moofOffset: e.byteOffset + r,
						tfdt: o,
						tfhd: c,
						truns: l
					});
				}
				t = s;
			}
		}
		r = o;
	}
	return n;
}
function hs(e, t, n, r, i = !0) {
	return _s(e, t, r, i);
}
function gs(e, t, n, r, i = !1) {
	let a = [];
	return {
		samples: a,
		sampleData: {
			includeSampleDetails: i,
			tracks: _s(t.samples, n, r, i, {
				isHEVCFlavor: rc(t.codec),
				samples: a,
				timeOffset: e,
				timescale: t.timescale,
				trackId: t.id
			})
		}
	};
}
function _s(e, t, n, r, i) {
	let a = {}, o = !1, s = ms(e), c = e.byteLength;
	for (let l = 0; l < s.length; l++) {
		let { moofOffset: u, tfdt: d, tfhd: f, truns: p } = s[l], m = J(f, 4), h = t[m];
		if (!h) continue;
		let g = a[m] || (a[m] = {
			start: NaN,
			duration: 0,
			sampleCount: 0,
			trun: [],
			timescale: h.timescale,
			type: h.type
		}), _;
		if (d) {
			let e = d[0];
			_ = J(d, 4), e === 1 && (_ === co ? n.warn("[mp4-demuxer]: Ignoring assumed invalid signed 64-bit track fragment decode time") : (_ *= co + 1, _ += J(d, 8))), R(_) && (!R(g.start) || _ < g.start) && (g.start = _), i && R(_) && (i.timeOffset = _ / i.timescale);
		}
		let v = i?.trackId === m && h.type === W.VIDEO, y = h.default, b = J(f, 0) & 0xffffff, x = y?.duration || 0, S, C = y?.sampleSize || 0, w = 8;
		b & 1 && (w += 8), b & 2 && (w += 4), b & 8 && (x = J(f, w), S = f.byteOffset - e.byteOffset + w, w += 4), b & 16 && (C = J(f, w));
		let T = 0, E = !!(b & 1), D = !E && !!(b & 131072);
		E ? (T = J(f, 8), T *= 2 ** 32, T += J(f, 12)) : D && (T = u);
		let O = _ || 0, k = 0, A = x;
		for (let t = 0; t < p.length; t++) {
			let n = p[t], a = J(n, 4), o = g.sampleCount;
			g.sampleCount += a;
			let s = n[3] & 1, l = 0, u = n[3] & 4, d = n[2] & 1, f = n[2] & 2, m = n[2] & 4, h = n[2] & 8, _ = 8;
			s && (l = mo(n, _), _ += 4), u && (!(n[_ + 1] & 1) && g.keyFrameIndex === void 0 && (g.keyFrameIndex = o), _ += 4);
			let y = T + l, b, w, E;
			if (!r && n[1] === 0 && n[2] === 6 && n[3] === 1) {
				let t = O, r = y, o = _, s = -1, l = 0, u = 0, d = i?.timeOffset ?? 0, f = x / (i?.timescale ?? 1), p = i?.isHEVCFlavor === !0, m = p ? 2 : 1;
				for (let t = 0; t < a; t++) {
					let r = n[_] === 0 ? n[_ + 1] << 16 | n[_ + 2] << 8 | n[_ + 3] : J(n, _), a = s === -1 && g.keyFrameIndex === void 0 && !(n[_ + 5] & 1);
					_ += 8;
					let o = y + r;
					if (v) {
						if (r > 0) {
							let t = y;
							do {
								let n = e[t] === 0 ? e[t + 1] << 16 | e[t + 2] << 8 | e[t + 3] : J(e, t);
								t += 4;
								let r = e[t], a = p ? r >> 1 & 63 : r & 31;
								(p ? a === 39 || a === 40 : a === 6) && ac(e.subarray(t, t + n), m, d, i.samples), t += n;
							} while (t < o);
						}
						d += f;
					}
					y = o, a && (s = t, l = y);
				}
				if (y <= c) u = a;
				else {
					let e = r, t = o;
					for (let r = 0; r < a; r++) {
						let i = n[t] === 0 ? n[t + 1] << 16 | n[t + 2] << 8 | n[t + 3] : J(n, t);
						if ((e += i) > c) break;
						u = r + 1, t += 8;
					}
				}
				if (v && (i.timeOffset = d), s !== -1 && l <= c && g.keyFrameIndex === void 0 && (g.keyFrameIndex = s, g.keyFrameStart = t + s * x), u) {
					(!R(g.ptsMin) || t < g.ptsMin) && (g.ptsMin = t);
					let e = t + u * x;
					(!R(g.ptsMax) || e > g.ptsMax) && (g.ptsMax = e);
				}
				let h = x * a;
				O = t + h, k += h;
			} else {
				r && (b = [], w = {
					sampleOffset: y,
					samples: b,
					defaultSampleDurationOffset: S
				}, y <= c && g.trun.push(w));
				for (let t = 0; t < a; t++) {
					let a, o, s;
					d ? (r && (a = n.byteOffset - e.byteOffset + _), A = J(n, _), _ += 4) : A = x, f ? (E = J(n, _), _ += 4) : E = C, m && (s = n[_ + 1] & 1 ? 1 : 0, r && (o = {
						isNonSync: s,
						dependsOn: (n[_] & 3) == 1 ? 1 : 2
					}), _ += 4);
					let l = 0;
					if (h && (l = n[0] === 0 ? J(n, _) : mo(n, _), _ += 4), v) {
						let t = y, n = 0;
						for (; n < E;) {
							let r = J(e, t);
							t += 4, ic(i.isHEVCFlavor, e[t]) && ac(e.subarray(t, t + r), i.isHEVCFlavor ? 2 : 1, i.timeOffset + l / i.timescale, i.samples), t += r, n += r + 4;
						}
						i.timeOffset += A / i.timescale;
					}
					if ((y += E) <= c) {
						w && a !== void 0 && (w.lastSampleDurationOffset = a), s === 0 && g.keyFrameIndex === void 0 && (g.keyFrameIndex = t, g.keyFrameStart = O);
						let e = O + l;
						(!R(g.ptsMin) || e < g.ptsMin) && (g.ptsMin = e), (!R(g.ptsMax) || e + A > g.ptsMax) && (g.ptsMax = e + A), b && (b[t] = {
							cts: l,
							duration: A,
							flags: o,
							size: E
						});
					}
					O += A, k += A;
				}
				!k && x && (k += x * a);
			}
		}
		g.duration += k, g.duration && (o = !0);
	}
	if (!o) {
		let t = 1e400, n = 0, r = Y(e, ["sidx"]);
		for (let e = 0; e < r.length; e++) {
			let i = es(r[e]);
			if (i != null && i.references) {
				t = Math.min(t, i.earliestPresentationTime / i.timescale);
				let e = i.references.reduce((e, t) => e + t.info.duration || 0, 0);
				n = Math.max(n, e + i.earliestPresentationTime / i.timescale);
			}
		}
		n && R(n) && Object.keys(a).forEach((e) => {
			a[e].duration || (a[e].duration = n * a[e].timescale - a[e].start);
		});
	}
	return a;
}
function ec(e) {
	let t = {
		valid: null,
		remainder: null
	}, n = Y(e, ["moof"]);
	if (n.length < 2) return t.remainder = e, t;
	let r = n[n.length - 1];
	return t.valid = e.slice(0, r.byteOffset - 8), t.remainder = e.slice(r.byteOffset - 8), t;
}
function tc(e, t) {
	let n = new Uint8Array(e.length + t.length);
	return n.set(e), n.set(t, e.length), n;
}
function nc(e, t) {
	let n = [], r = t.samples, i = t.timescale, a = t.id, o = !1;
	return Y(r, ["moof"]).map((s) => {
		let c = s.byteOffset - 8;
		Y(s, ["traf"]).map((s) => {
			let l = Y(s, ["tfdt"]).map((e) => {
				let t = e[0], n = J(e, 4);
				return t === 1 && (n *= 2 ** 32, n += J(e, 8)), n / i;
			})[0];
			return l !== void 0 && (e = l), Y(s, ["tfhd"]).map((l) => {
				let u = J(l, 4), d = J(l, 0) & 0xffffff, f = !!(d & 1), p = 0, m = !!(d & 2), h = !!(d & 8), g = 0, _ = !!(d & 16), v = 0, y = !!(d & 32), b = !f && !!(d & 131072), x = 8;
				u === a && (f ? (p = J(l, x), x += 4, p *= 2 ** 32, p += J(l, x), x += 4) : b && (p = c), m && (x += 4), h && (g = J(l, x), x += 4), _ && (v = J(l, x), x += 4), y && (x += 4), t.type === "video" && (o = rc(t.codec)), Y(s, ["trun"]).map((a) => {
					let s = a[0], c = J(a, 0) & 0xffffff, l = !!(c & 1), u = 0, d = !!(c & 4), f = !!(c & 256), m = 0, h = !!(c & 512), _ = 0, y = !!(c & 1024), b = !!(c & 2048), x = 0, S = J(a, 4), C = 8;
					l && (u = J(a, C), C += 4), d && (C += 4);
					let w = p + u;
					for (let c = 0; c < S; c++) {
						if (f ? (m = J(a, C), C += 4) : m = g, h ? (_ = J(a, C), C += 4) : _ = v, y && (C += 4), b && (x = s === 0 ? J(a, C) : mo(a, C), C += 4), t.type === W.VIDEO) {
							let t = 0;
							for (; t < _;) {
								let a = J(r, w);
								w += 4, ic(o, r[w]) && ac(r.subarray(w, w + a), o ? 2 : 1, e + x / i, n), w += a, t += a + 4;
							}
						}
						e += m / i;
					}
				}));
			});
		});
	}), n;
}
function rc(e) {
	if (!e) return !1;
	let t = e.substring(0, 4);
	return t === "hvc1" || t === "hev1" || t === "dvh1" || t === "dvhe";
}
function ic(e, t) {
	if (e) {
		let e = t >> 1 & 63;
		return e === 39 || e === 40;
	}
	return (t & 31) == 6;
}
function ac(e, t, n, r) {
	let i = oc(e), a = 0;
	a += t;
	let o = 0, s = 0, c = 0;
	for (; a < i.length;) {
		o = 0;
		do {
			if (a >= i.length) break;
			c = i[a++], o += c;
		} while (c === 255);
		s = 0;
		do {
			if (a >= i.length) break;
			c = i[a++], s += c;
		} while (c === 255);
		let e = i.length - a, t = a;
		if (s < e) a += s;
		else if (s > e) {
			K.error(`Malformed SEI payload. ${s} is too small, only ${e} bytes left to parse.`);
			break;
		}
		if (o === 4) {
			if (i[t++] === 181) {
				let e = uo(i, t);
				if (t += 2, e === 49) {
					let e = J(i, t);
					if (t += 4, e === 0x47413934) {
						let e = i[t++];
						if (e === 3) {
							let a = i[t++], s = 31 & a, c = 64 & a, l = c ? 2 + s * 3 : 0, u = new Uint8Array(l);
							if (c) {
								u[0] = a;
								for (let e = 1; e < l; e++) u[e] = i[t++];
							}
							r.push({
								type: e,
								payloadType: o,
								pts: n,
								bytes: u
							});
						}
					}
				}
			}
		} else if (o === 5 && s > 16) {
			let e = [];
			for (let n = 0; n < 16; n++) {
				let r = i[t++].toString(16);
				e.push(r.length == 1 ? "0" + r : r), (n === 3 || n === 5 || n === 7 || n === 9) && e.push("-");
			}
			let a = s - 16, c = new Uint8Array(a);
			for (let e = 0; e < a; e++) c[e] = i[t++];
			r.push({
				payloadType: o,
				pts: n,
				uuid: e.join(""),
				userData: ps(c),
				userDataBytes: c
			});
		}
	}
}
function oc(e) {
	let t = e.byteLength, n, r = e.indexOf(3, 3);
	for (; r !== -1;) e[r - 1] === 0 && e[r - 2] === 0 && (n ||= []).push(r), r = e.indexOf(3, r + 1);
	if (!n) return e;
	let i = t - n.length, a = new Uint8Array(i), o = 0, s = 0;
	for (let t = 0; t < i; s++, t++) s === n[o] && (s++, o++), a[t] = e[s];
	return a;
}
function sc(e) {
	let t = e[0], n = "", r = "", i = 0, a = 0, o, s = 0, c = 0, l = 4;
	if (t === 0) {
		let t = po(e, l), o = t === null ? null : po(e, l + t.length);
		t !== null && o !== null ? (n = t, r = o, l += t.length + o.length, i = J(e, l), l += 4, a = J(e, l), l += 4, s = J(e, l), l += 4, c = J(e, l), l += 4) : (K.warn(`Unterminated ${t === null ? "scheme_id_uri" : "value"} in parsing emsg box: version 0 box ends inside a string, dropping all of its fields`), l = e.length);
	} else if (t === 1) {
		i = J(e, l), l += 4;
		let t = J(e, l);
		l += 4;
		let a = J(e, l);
		l += 4, o = 2 ** 32 * t + a, on(o) || (o = 2 ** 53 - 1, K.warn("Presentation time exceeds safe integer limit and wrapped to max safe integer in parsing emsg box")), s = J(e, l), l += 4, c = J(e, l), l += 4;
		let u = po(e, l), d = u === null ? null : po(e, l + u.length);
		u !== null && (n = u, l += u.length), d === null ? (K.warn(`Unterminated ${u === null ? "scheme_id_uri" : "value"} in parsing emsg box: version 1 box ends inside a string, dropping its ${u === null ? "strings and payload" : "value and payload"}`), l = e.length) : (r = d, l += d.length);
	}
	let u = e.subarray(l, e.byteLength);
	return {
		schemeIdUri: n,
		value: r,
		timeScale: i,
		presentationTime: o,
		presentationTimeDelta: a,
		eventDuration: s,
		id: c,
		payload: u
	};
}
var cc = fc("userAgent");
fc("vendor");
var lc, uc, dc;
function fc(e) {
	try {
		return navigator[e] || "";
	} catch {}
	return "";
}
function pc() {
	if (dc === void 0) {
		let e = cc.match(/Safari\/(\d+)/i);
		dc = e ? parseInt(e[1]) : 0;
	}
	return dc;
}
function mc() {
	if (lc === void 0) {
		let e = cc.match(/Chrome\/(\d+)/i);
		lc = e ? parseInt(e[1]) : 0;
	}
	return lc;
}
function hc() {
	if (uc === void 0) {
		let e = cc.match(/Firefox\/(\d+)/i);
		uc = e ? parseInt(e[1]) : 0;
	}
	return uc;
}
function gc() {
	return /Android/.test(cc);
}
var _c = {
	audio: {
		a3ds: 1,
		"ac-3": .95,
		"ac-4": 1,
		alac: .9,
		alaw: 1,
		dra1: 1,
		"dts+": 1,
		"dts-": 1,
		dtsc: 1,
		dtse: 1,
		dtsh: 1,
		"ec-3": .9,
		enca: 1,
		fLaC: .9,
		flac: .9,
		FLAC: .9,
		g719: 1,
		g726: 1,
		m4ae: 1,
		mha1: 1,
		mha2: 1,
		mhm1: 1,
		mhm2: 1,
		mlpa: 1,
		mp4a: 1,
		"raw ": 1,
		Opus: 1,
		opus: 1,
		samr: 1,
		sawb: 1,
		sawp: 1,
		sevc: 1,
		sqcp: 1,
		ssmv: 1,
		twos: 1,
		ulaw: 1
	},
	video: {
		avc1: 1,
		avc2: 1,
		avc3: 1,
		avc4: 1,
		avcp: 1,
		av01: .8,
		dav1: .8,
		drac: 1,
		dva1: 1,
		dvav: 1,
		dvh1: .7,
		dvhe: .7,
		encv: 1,
		hev1: .75,
		hvc1: .75,
		mjp2: 1,
		mp4v: 1,
		mvc1: 1,
		mvc2: 1,
		mvc3: 1,
		mvc4: 1,
		resv: 1,
		rv60: 1,
		s263: 1,
		svc1: 1,
		svc2: 1,
		"vc-1": 1,
		vp08: 1,
		vp09: .9
	},
	text: {
		stpp: 1,
		wvtt: 1
	},
	image: { mjpg: 1 }
};
function el(e, t) {
	let n = _c[t];
	return !!n && !!n[e.slice(0, 4)];
}
function tl(e, t, n = !0) {
	return !e.split(",").some((e) => !nl(e, t, n));
}
function nl(e, t, n = !0) {
	return di(n)?.isTypeSupported(rl(e, t)) ?? !1;
}
function rl(e, t) {
	return `${t}/mp4;codecs=${e}`;
}
function il(e) {
	if (e) {
		let t = e.substring(0, 4);
		return _c.video[t];
	}
	return 2;
}
function al(e) {
	let t = /\(Windows.+Firefox\//i.test(cc);
	return e.split(",").reduce((e, n) => {
		let r = t && rc(n) ? 9 : _c.video[n];
		return r ? (r * 2 + e) / (e ? 3 : 2) : (_c.audio[n] + e) / (e ? 2 : 1);
	}, 0);
}
var ol = {};
function sl(e, t = !0) {
	if (ol[e]) return ol[e];
	let n = {
		flac: [
			"flac",
			"fLaC",
			"FLAC"
		],
		opus: ["opus", "Opus"],
		"mp4a.40.34": ["mp3"]
	}[e];
	for (let i = 0; i < n.length; i++) {
		var r;
		if (nl(n[i], "audio", t)) return ol[e] = n[i], n[i];
		if (n[i] === "mp3" && (r = di(t)) != null && r.isTypeSupported("audio/mpeg")) return "";
	}
	return e;
}
var cl = /flac|opus|mp4a\.40\.34/i;
function ll(e, t = !0) {
	return e.replace(cl, (e) => sl(e.toLowerCase(), t));
}
function ul(e, t) {
	let n = [];
	if (e) {
		let t = e.split(",");
		for (let e = 0; e < t.length; e++) el(t[e], "video") || n.push(t[e]);
	}
	return t && n.push(t), n.join(",");
}
function dl(e, t) {
	if (e && (e.length > 4 || [
		"ac-3",
		"ec-3",
		"alac",
		"fLaC",
		"Opus"
	].indexOf(e) !== -1) && (fl(e, "audio") || fl(e, "video"))) return e;
	if (t) {
		let n = t.split(",");
		if (n.length > 1) {
			if (e) {
				for (let t = n.length; t--;) if (n[t].substring(0, 4) === e.substring(0, 4)) return n[t];
			}
			return n[0];
		}
	}
	return t || e;
}
function fl(e, t) {
	return el(e, t) && nl(e, t);
}
function pl(e) {
	let t = e.split(",");
	for (let e = 0; e < t.length; e++) {
		let n = t[e].split(".");
		n.length > 2 && n[0] === "avc1" && (t[e] = `avc1.${parseInt(n[1]).toString(16)}${("000" + parseInt(n[2]).toString(16)).slice(-4)}`);
	}
	return t.join(",");
}
function ml(e) {
	let t = di(e) || { isTypeSupported: () => !1 };
	return {
		mpeg: t.isTypeSupported("audio/mpeg"),
		mp3: t.isTypeSupported("audio/mp4; codecs=\"mp3\""),
		ac3: !1
	};
}
function hl(e) {
	return e.replace(/^.+codecs=["']?([^"']+).*$/, "$1");
}
function gl(e, t, n) {
	let r = encodeURIComponent(t), i = `${r}=${encodeURIComponent(n)}`, a = !1, o = [];
	e.search.substring(1).split("&").forEach((e) => {
		e === r || e.startsWith(r + "=") ? a ||= (o.push(i), !0) : e && o.push(e);
	}), a || o.push(i), e.search = o.join("&");
}
var _l = [
	"NONE",
	"TYPE-0",
	"TYPE-1",
	null
];
function eu(e) {
	return _l.indexOf(e) > -1;
}
var tu = [
	"SDR",
	"PQ",
	"HLG"
];
function nu(e) {
	return !!e && tu.indexOf(e) > -1;
}
var ru = {
	No: "",
	Yes: "YES",
	v2: "v2"
};
function iu(e) {
	let { canSkipUntil: t, canSkipDateRanges: n, age: r } = e, i = r < t / 2;
	return t && i ? n ? ru.v2 : ru.Yes : ru.No;
}
var au = class {
	constructor(e, t, n) {
		this.msn = void 0, this.part = void 0, this.skip = void 0, this.msn = e, this.part = t, this.skip = n;
	}
	addDirectives(e) {
		let t = new self.URL(e);
		return this.msn !== void 0 && gl(t, "_HLS_msn", this.msn.toString()), this.part !== void 0 && gl(t, "_HLS_part", this.part.toString()), this.skip && gl(t, "_HLS_skip", this.skip), t.href;
	}
}, ou = class {
	constructor(e) {
		if (this._attrs = void 0, this.audioCodec = void 0, this.bitrate = void 0, this.codecSet = void 0, this.url = void 0, this.frameRate = void 0, this.height = void 0, this.id = void 0, this.name = void 0, this.supplemental = void 0, this.videoCodec = void 0, this.width = void 0, this.imageCodec = void 0, this.iframes = void 0, this.details = void 0, this.fragmentError = 0, this.loadError = 0, this.loadErrorTime = 0, this.loaded = void 0, this.realBitrate = 0, this.supportedPromise = void 0, this.supportedResult = void 0, this._avgBitrate = 0, this._audioGroups = void 0, this._subtitleGroups = void 0, this._urlId = 0, this.url = [e.url], this._attrs = [e.attrs], this.bitrate = e.bitrate, e.details && (this.details = e.details), this.id = e.id || 0, this.name = e.name, this.width = e.width || 0, this.height = e.height || 0, this.frameRate = e.attrs.optionalFloat("FRAME-RATE", 0), this._avgBitrate = e.attrs.decimalInteger("AVERAGE-BANDWIDTH"), this.audioCodec = e.audioCodec, this.videoCodec = e.videoCodec, "imageCodec" in e && (this.imageCodec = e.imageCodec), this.codecSet = [e.videoCodec, e.audioCodec].filter((e) => !!e).map((e) => e.substring(0, 4)).join(","), "supplemental" in e) {
			this.supplemental = e.supplemental;
			let t = e.supplemental?.videoCodec;
			t && t !== e.videoCodec && (this.codecSet += `,${t.substring(0, 4)}`);
		}
		"iframes" in e && e.iframes ? this.iframes = !0 : (this.addGroupId("audio", e.attrs.AUDIO), this.addGroupId("text", e.attrs.SUBTITLES));
	}
	get maxBitrate() {
		return Math.max(this.realBitrate, this.bitrate);
	}
	get averageBitrate() {
		return this._avgBitrate || this.realBitrate || this.bitrate;
	}
	get attrs() {
		return this._attrs[0];
	}
	get codecs() {
		return this.attrs.CODECS || "";
	}
	get pathwayId() {
		return this.attrs["PATHWAY-ID"] || ".";
	}
	get videoRange() {
		return this.attrs["VIDEO-RANGE"] || "SDR";
	}
	get score() {
		return this.attrs.optionalFloat("SCORE", 0);
	}
	get uri() {
		return this.url[0] || "";
	}
	hasAudioGroup(e) {
		return su(this._audioGroups, e);
	}
	hasSubtitleGroup(e) {
		return su(this._subtitleGroups, e);
	}
	get audioGroups() {
		return this._audioGroups;
	}
	get subtitleGroups() {
		return this._subtitleGroups;
	}
	addGroupId(e, t) {
		if (t) {
			if (e === "audio") {
				let e = this._audioGroups;
				(e ||= this._audioGroups = []).indexOf(t) === -1 && e.push(t);
			} else if (e === "text") {
				let e = this._subtitleGroups;
				(e ||= this._subtitleGroups = []).indexOf(t) === -1 && e.push(t);
			}
		}
	}
	get urlId() {
		return 0;
	}
	set urlId(e) {}
	get audioGroupIds() {
		return this.audioGroups ? [this.audioGroupId] : void 0;
	}
	get textGroupIds() {
		return this.subtitleGroups ? [this.textGroupId] : void 0;
	}
	get audioGroupId() {
		return this.audioGroups?.[0];
	}
	get textGroupId() {
		return this.subtitleGroups?.[0];
	}
	addFallback() {}
};
function su(e, t) {
	return !t || !e ? !1 : e.indexOf(t) !== -1;
}
function cu() {
	if (typeof matchMedia == "function") {
		let e = matchMedia("(dynamic-range: high)"), t = matchMedia("bad query");
		if (e.media !== t.media) return e.matches === !0;
	}
	return !1;
}
function lu(e, t) {
	let n = !1, r = [];
	if (e && (n = e !== "SDR", r = [e]), t) {
		r = t.allowedVideoRanges || tu.slice(0);
		let e = r.join("") !== "SDR" && !t.videoCodec;
		(n = t.preferHDR === void 0 ? e && cu() : t.preferHDR) || (r = ["SDR"]);
	}
	return {
		preferHDR: n,
		allowedVideoRanges: r
	};
}
var uu = (e) => {
	let t = /* @__PURE__ */ new WeakSet();
	return (n, r) => {
		if (e && (r = e(n, r)), typeof r == "object" && r) {
			if (t.has(r)) return;
			t.add(r);
		}
		return r;
	};
}, du = (e, t) => JSON.stringify(e, uu(t));
function fu(e, t, n, r, i) {
	let a = Object.keys(e), o = r?.channels, s = r?.audioCodec, c = i?.videoCodec, l = o && parseInt(o) === 2, u = !1, d = !1, f = 1e400, p = 1e400, m = 1e400, h = 1e400, g = 0, _ = [], { preferHDR: v, allowedVideoRanges: y } = lu(t, i);
	for (let t = a.length; t--;) {
		let n = e[a[t]];
		u ||= n.channels[2] > 0, f = Math.min(f, n.minHeight), p = Math.min(p, n.minFramerate), m = Math.min(m, n.minBitrate), y.filter((e) => n.videoRanges[e] > 0).length > 0 && (d = !0);
	}
	f = R(f) ? f : 0, p = R(p) ? p : 0;
	let b = Math.max(1080, f), x = Math.max(30, p);
	m = R(m) ? m : n, n = Math.max(m, n), d || (t = void 0);
	let S = a.length > 1;
	return {
		codecSet: a.reduce((t, r) => {
			let i = e[r];
			if (r === t) return t;
			if (_ = d ? y.filter((e) => i.videoRanges[e] > 0) : [], S) {
				if (i.minBitrate > n) return pu(r, `min bitrate of ${i.minBitrate} > current estimate of ${n}`), t;
				if (!i.hasDefaultAudio) return pu(r, "no renditions with default or auto-select sound found"), t;
				if (s && r.indexOf(s.substring(0, 4)) % 5 != 0) return pu(r, `audio codec preference "${s}" not found`), t;
				if (o && !l) {
					if (!i.channels[o]) return pu(r, `no renditions with ${o} channel sound found (channels options: ${Object.keys(i.channels)})`), t;
				} else if ((!s || l) && u && i.channels[2] === 0) return pu(r, "no renditions with stereo sound found"), t;
				if (i.minHeight > b) return pu(r, `min resolution of ${i.minHeight} > maximum of ${b}`), t;
				if (i.minFramerate > x) return pu(r, `min framerate of ${i.minFramerate} > maximum of ${x}`), t;
				if (!_.some((e) => i.videoRanges[e] > 0)) return pu(r, `no variants with VIDEO-RANGE of ${du(_)} found`), t;
				if (c && r.indexOf(c.substring(0, 4)) % 5 != 0) return pu(r, `video codec preference "${c}" not found`), t;
				if (i.maxScore < g) return pu(r, `max score of ${i.maxScore} < selected max of ${g}`), t;
			}
			return t && (al(r) >= al(t) || i.fragmentError > e[t].fragmentError) ? t : (h = i.minIndex, g = i.maxScore, r);
		}, void 0),
		videoRanges: _,
		preferHDR: v,
		minFramerate: p,
		minBitrate: m,
		minIndex: h
	};
}
function pu(e, t) {
	K.log(`[abr] start candidates with "${e}" ignored because ${t}`);
}
function mu(e) {
	return e.reduce((e, t) => {
		let n = e.groups[t.groupId];
		(n ||= e.groups[t.groupId] = {
			tracks: [],
			channels: { 2: 0 },
			hasDefault: !1,
			hasAutoSelect: !1
		}).tracks.push(t);
		let r = t.channels || "2";
		return n.channels[r] = (n.channels[r] || 0) + 1, n.hasDefault = n.hasDefault || t.default, n.hasAutoSelect = n.hasAutoSelect || t.autoselect, n.hasDefault && (e.hasDefaultAudio = !0), n.hasAutoSelect && (e.hasAutoSelectAudio = !0), e;
	}, {
		hasDefaultAudio: !1,
		hasAutoSelectAudio: !1,
		groups: {}
	});
}
function hu(e, t, n, r) {
	return e.slice(n, r + 1).reduce((e, t, n) => {
		if (!t.codecSet) return e;
		let r = t.audioGroups, i = e[t.codecSet];
		i || (e[t.codecSet] = i = {
			minBitrate: 1e400,
			minHeight: 1e400,
			minFramerate: 1e400,
			minIndex: n,
			maxScore: 0,
			videoRanges: { SDR: 0 },
			channels: { 2: 0 },
			hasDefaultAudio: !r,
			fragmentError: 0
		}), i.minBitrate = Math.min(i.minBitrate, t.bitrate);
		let a = Math.min(t.height, t.width);
		return i.minHeight = Math.min(i.minHeight, a), i.minFramerate = Math.min(i.minFramerate, t.frameRate), i.minIndex = Math.min(i.minIndex, n), i.maxScore = Math.max(i.maxScore, t.score), i.fragmentError += t.fragmentError, i.videoRanges[t.videoRange] = (i.videoRanges[t.videoRange] || 0) + 1, e;
	}, {});
}
function gu(e, t) {
	return !!e && e !== t.loadLevelObj?.uri;
}
var _u = class extends ei {
	constructor(e) {
		super("abr", e.logger), this.hls = void 0, this.lastLevelLoadSec = 0, this.lastLoadedFragLevel = -1, this.firstSelection = -1, this.firstAutoFloor = -1, this._nextAutoLevel = -1, this.nextAutoLevelKey = "", this.audioTracksByGroup = null, this.codecTiers = null, this.timer = -1, this.fragCurrent = null, this.partCurrent = null, this.bitrateTestDelay = 0, this.rebufferNotice = -1, this.supportedCache = {}, this.bwEstimator = void 0, this._abandonRulesCheck = (e) => {
			let { fragCurrent: t, partCurrent: n, hls: r } = this;
			if (!r) return;
			let { autoLevelEnabled: i, media: a } = r;
			if (!t || !a) return;
			let o = performance.now(), s = n ? n.stats : t.stats, c = n ? n.duration : t.duration, l = o - s.loading.start, u = r.minAutoLevel, d = t.level, f = this._nextAutoLevel;
			if (s.aborted || s.loaded && s.loaded === s.total || d <= u) {
				this.clearTimer(), this._nextAutoLevel = -1;
				return;
			}
			if (!i) return;
			let p = f > -1 && f !== d, m = !!e || p;
			if (!m && (a.paused || !a.playbackRate || !a.readyState)) return;
			let h = r.mainForwardBufferInfo;
			if (!m && h === null) return;
			let g = this.bwEstimator.getEstimateTTFB(), _ = Math.abs(a.playbackRate);
			if (l <= Math.max(g, 1e3 * (c / (_ * 2)))) return;
			let v = h ? h.len / _ : 0, y = s.loading.first ? s.loading.first - s.loading.start : -1, b = s.loaded && y > -1, x = this.getBwEstimate(), S = r.levels, C = S[d], w = Math.max(s.loaded, Math.round(c * (t.bitrate || C.averageBitrate) / 8)), T = b ? l - y : l;
			T < 1 && b && (T = Math.min(l, s.loaded * 8 / x));
			let E = b ? s.loaded * 1e3 / T : 0, D = g / 1e3, O = E ? (w - s.loaded) / E : w * 8 / x + D;
			if (O <= v) return;
			let k = E ? E * 8 : x, A = (e?.details || r.latestLevelDetails)?.live === !0, j = r.config.abrBandWidthUpFactor, M = 1e400, N;
			for (N = d - 1; N > u; N--) {
				let e = S[N].maxBitrate, t = !S[N].details || A;
				if ((M = this.getTimeToLoadFrag(D, k, c * e, t)) < Math.min(v, c + D)) break;
			}
			if (M >= O || M > c * 10) return;
			b ? this.bwEstimator.sample(l - Math.min(g, y), s.loaded) : this.bwEstimator.sampleTTFB(l);
			let ee = S[N].maxBitrate;
			this.getBwEstimate() * j > ee && (this.firstAutoFloor = Math.min(N, r.firstLevel), this.resetEstimator(ee));
			let te = this.findBestLevel(ee, u, N, 0, v, 1, 1);
			te > -1 && (N = te), this.warn(`Fragment ${t.sn}${n ? " part " + n.index : ""} of level ${d} is loading too slowly;
      Fragment duration: ${t.duration.toFixed(3)}
      Time to underbuffer: ${v.toFixed(3)} s
      Estimated load time for current fragment: ${O.toFixed(3)} s
      Estimated load time for down switch fragment: ${M.toFixed(3)} s
      TTFB estimate: ${y | 0} ms
      Current BW estimate: ${R(x) ? x | 0 : "Unknown"} bps
      New BW estimate: ${this.getBwEstimate() | 0} bps
      Switching to level ${N} @ ${ee | 0} bps`), r.nextLoadLevel = r.nextAutoLevel = N, this.clearTimer();
			let ne = () => {
				this.clearTimer();
				let e = this.hls;
				if (this.fragCurrent === t && e.loadLevel === N && N > 0) {
					let n = this.getStarvationDelay();
					if (this.warn(`Aborting inflight request ${N > 0 ? "and switching down" : ""}
      Fragment duration: ${t.duration.toFixed(3)} s
      Time to underbuffer: ${n.toFixed(3)} s`), t.abortRequests(), this.fragCurrent = this.partCurrent = null, N > u) {
						let t = this.findBestLevel(e.levels[u].bitrate, u, N, 0, n, 1, 1);
						t === -1 && (t = u), e.nextLoadLevel = e.nextAutoLevel = t, this.firstAutoFloor = Math.min(t, e.firstLevel), this.resetEstimator(e.levels[t].bitrate);
					}
				}
			};
			p || O > M * 2 ? ne() : this.timer = self.setInterval(ne, M * 1e3), r.trigger(V.FRAG_LOAD_EMERGENCY_ABORTED, {
				frag: t,
				part: n,
				stats: s
			});
		}, this.hls = e, this.bwEstimator = this.initEstimator(), this.registerListeners();
	}
	resetEstimator(e) {
		this.hls && (e && (this.log(`setting initial bwe to ${e}`), this.hls.config.abrEwmaDefaultEstimate = e), this.firstSelection = -1, this.bwEstimator = this.initEstimator());
	}
	initEstimator() {
		let e = this.hls.config;
		return new _r(e.abrEwmaSlowVoD, e.abrEwmaFastVoD, e.abrEwmaDefaultEstimate);
	}
	registerListeners() {
		let e = this.hls;
		e.on(V.MANIFEST_LOADING, this.onManifestLoading, this), e.on(V.FRAG_LOADING, this.onFragLoading, this), e.on(V.FRAG_LOADED, this.onFragLoaded, this), e.on(V.FRAG_BUFFERED, this.onFragBuffered, this), e.on(V.LEVEL_SWITCHING, this.onLevelSwitching, this), e.on(V.LEVEL_LOADED, this.onLevelLoaded, this), e.on(V.LEVELS_UPDATED, this.onLevelsUpdated, this), e.on(V.MAX_AUTO_LEVEL_UPDATED, this.onMaxAutoLevelUpdated, this), e.on(V.ERROR, this.onError, this);
	}
	unregisterListeners() {
		let { hls: e } = this;
		e && (e.off(V.MANIFEST_LOADING, this.onManifestLoading, this), e.off(V.FRAG_LOADING, this.onFragLoading, this), e.off(V.FRAG_LOADED, this.onFragLoaded, this), e.off(V.FRAG_BUFFERED, this.onFragBuffered, this), e.off(V.LEVEL_SWITCHING, this.onLevelSwitching, this), e.off(V.LEVEL_LOADED, this.onLevelLoaded, this), e.off(V.LEVELS_UPDATED, this.onLevelsUpdated, this), e.off(V.MAX_AUTO_LEVEL_UPDATED, this.onMaxAutoLevelUpdated, this), e.off(V.ERROR, this.onError, this));
	}
	destroy() {
		this.unregisterListeners(), this.clearTimer(), this.hls = this._abandonRulesCheck = this.supportedCache = null, this.audioTracksByGroup = this.codecTiers = this.fragCurrent = this.partCurrent = null;
	}
	onManifestLoading(e, t) {
		this.lastLoadedFragLevel = -1, this.firstSelection = -1, this.firstAutoFloor = -1, this.lastLevelLoadSec = 0, this.supportedCache = {}, this.fragCurrent = this.partCurrent = null, this.onLevelsUpdated(), this.clearTimer();
	}
	onLevelsUpdated() {
		this.lastLoadedFragLevel > -1 && this.fragCurrent && (this.lastLoadedFragLevel = this.fragCurrent.level), this._nextAutoLevel = -1, this.onMaxAutoLevelUpdated(), this.codecTiers = null, this.audioTracksByGroup = null;
	}
	onMaxAutoLevelUpdated() {
		this.firstSelection = -1, this.nextAutoLevelKey = "";
	}
	onFragLoading(e, t) {
		let n = t.frag;
		this.ignoreFragment(n) || (n.bitrateTest || (this.fragCurrent = n, this.partCurrent = t.part ?? null), this.clearTimer(), this.timer = self.setInterval(this._abandonRulesCheck, 100));
	}
	onLevelSwitching(e, t) {
		this.clearTimer();
	}
	onError(e, t) {
		if (!t.fatal) switch (t.details) {
			case B.BUFFER_ADD_CODEC_ERROR:
			case B.BUFFER_APPEND_ERROR:
				this.lastLoadedFragLevel = -1, this.firstSelection = -1;
				break;
			case B.FRAG_LOAD_TIMEOUT: {
				let e = t.frag, { fragCurrent: n, partCurrent: r } = this;
				if (e && gn(e, n)) {
					let t = performance.now(), n = r ? r.stats : e.stats, i = t - n.loading.start, a = n.loading.first ? n.loading.first - n.loading.start : -1;
					if (n.loaded && a > -1) {
						let e = this.bwEstimator.getEstimateTTFB();
						this.bwEstimator.sample(i - Math.min(e, a), n.loaded);
					} else this.bwEstimator.sampleTTFB(i);
				}
			}
		}
	}
	getTimeToLoadFrag(e, t, n, r) {
		return e + n / t + (r ? e + this.lastLevelLoadSec : 0);
	}
	onLevelLoaded(e, t) {
		let n = this.hls.config, { loading: r } = t.stats, i = r.end - r.first;
		R(i) && (this.lastLevelLoadSec = i / 1e3), t.details.live ? this.bwEstimator.update(n.abrEwmaSlowLive, n.abrEwmaFastLive) : this.bwEstimator.update(n.abrEwmaSlowVoD, n.abrEwmaFastVoD), this.timer > -1 && this._abandonRulesCheck(t.levelInfo);
	}
	onFragLoaded(e, t) {
		var n;
		let { frag: r, part: i } = t, a = i ? i.stats : r.stats;
		if (r.type === U.MAIN && this.bwEstimator.sampleTTFB(a.loading.first - a.loading.start), !this.ignoreFragment(r)) {
			if (this.clearTimer(), r.level === this._nextAutoLevel && (this._nextAutoLevel = -1), this.firstSelection = -1, (n = this.hls) != null && n.config.abrMaxWithRealBitrate) {
				let e = i ? i.duration : r.duration, t = this.hls.levels[r.level], n = (t.loaded ? t.loaded.bytes : 0) + a.loaded, o = (t.loaded ? t.loaded.duration : 0) + e;
				t.loaded = {
					bytes: n,
					duration: o
				}, t.realBitrate = Math.round(8 * n / o);
			}
			if (r.bitrateTest) {
				let e = {
					stats: a,
					frag: r,
					part: i,
					id: r.type
				};
				this.onFragBuffered(V.FRAG_BUFFERED, e), r.bitrateTest = !1;
			} else this.lastLoadedFragLevel = r.level;
		}
	}
	onFragBuffered(e, t) {
		let { frag: n, part: r } = t, i = r != null && r.stats.loaded ? r.stats : n.stats;
		if (i.aborted || this.ignoreFragment(n)) return;
		let a = ((n.bitrate || 0) >= 1e5 ? i.parsing.end : i.loading.end) - i.loading.start - Math.min(i.loading.first - i.loading.start, this.bwEstimator.getEstimateTTFB());
		this.bwEstimator.sample(a, i.loaded), i.bwEstimate = this.getBwEstimate(), n.bitrateTest ? this.bitrateTestDelay = a / 1e3 : (this.bitrateTestDelay = 0, this.firstAutoFloor > -1 && this.bwEstimator.canEstimate() && (this.firstAutoFloor = -1));
	}
	ignoreFragment(e) {
		return e.type !== U.MAIN || e.sn === "initSegment";
	}
	clearTimer() {
		this.timer > -1 && (self.clearInterval(this.timer), this.timer = -1);
	}
	get firstAutoLevel() {
		let { hls: e } = this;
		if (!e) return 0;
		let { maxAutoLevel: t, minAutoLevel: n } = e, r = this.getBwEstimate(), i = this.getStarvationDelay(), a = e.config.maxStarvationDelay, o = this.findBestLevel(r, n, t, i / 2, a, 1, 1);
		if (o > -1) return o;
		let s = e.firstLevel, c = this.firstAutoFloor === -1 ? 1e400 : this.firstAutoFloor, l = Math.min(Math.max(s, n), t, c);
		return this.warn(`Could not find best starting auto level. Defaulting to first in playlist ${s} clamped to ${l}`), l;
	}
	get forcedAutoLevel() {
		return this.nextAutoLevelKey ? -1 : this._nextAutoLevel;
	}
	get nextAutoLevel() {
		if (!this.hls) return -1;
		let e = this.forcedAutoLevel, t = this.bwEstimator.canEstimate(), n = this.lastLoadedFragLevel > -1;
		if (e !== -1 && (!t || !n || this.nextAutoLevelKey === this.getAutoLevelKey())) return e;
		let r = t && n ? this.getNextABRAutoLevel() : this.firstAutoLevel;
		if (e !== -1) {
			let t = this.hls.levels;
			if (t.length > Math.max(e, r) && t[e].loadError <= t[r].loadError) return e;
		}
		return this._nextAutoLevel = r, this.nextAutoLevelKey = this.getAutoLevelKey(), r;
	}
	getAutoLevelKey() {
		return `${this.getBwEstimate()}_${this.getStarvationDelay().toFixed(2)}`;
	}
	getNextABRAutoLevel() {
		let { fragCurrent: e, partCurrent: t, hls: n } = this;
		if (!n) return -1;
		if (n.levels.length <= 1) return n.loadLevel;
		let { maxAutoLevel: r, config: i, minAutoLevel: a } = n, o = t ? t.duration : e ? e.duration : 0, s = this.getBwEstimate(), c = this.getStarvationDelay(), l = i.abrBandWidthFactor, u = i.abrBandWidthUpFactor;
		if (c) {
			let e = this.findBestLevel(s, a, r, c, 0, l, u);
			if (e >= 0) return this.rebufferNotice = -1, e;
		}
		let d = o ? Math.min(o, i.maxStarvationDelay) : i.maxStarvationDelay;
		if (!c) {
			let e = this.bitrateTestDelay;
			e && (d = (o ? Math.min(o, i.maxLoadingDelay) : i.maxLoadingDelay) - e, this.info(`bitrate test took ${Math.round(1e3 * e)}ms, set first fragment max fetchDuration to ${Math.round(1e3 * d)} ms`), l = u = 1);
		}
		let f = this.findBestLevel(s, a, r, c, d, l, u);
		if (this.rebufferNotice !== f && (this.rebufferNotice = f, this.info(`${c ? "rebuffering expected" : "buffer is empty"}, optimal quality level ${f}`)), f > -1) return f;
		let p = n.levels[a], m = n.loadLevelObj;
		return m && p?.bitrate < m.bitrate ? a : n.loadLevel;
	}
	getStarvationDelay() {
		let e = this.hls, t = e?.media;
		if (!t) return 1e400;
		let n = t && t.playbackRate !== 0 ? Math.abs(t.playbackRate) : 1, r = e.mainForwardBufferInfo;
		return (r ? r.len : 0) / n;
	}
	getBwEstimate() {
		return this.bwEstimator.getEstimate();
	}
	findBestLevel(e, t, n, r, i, a, o) {
		let { hls: s, lastLoadedFragLevel: c, fragCurrent: l, partCurrent: u } = this;
		if (!s) return -1;
		let d = r + i, f = c === -1 ? s.firstLevel : c, { levels: p, allAudioTracks: m, loadLevel: h, latestLevelDetails: g, config: _ } = s;
		if (p.length === 1) return 0;
		let v = p[f], y = !!(g != null && g.live), b = h === -1 || c === -1, x, S = "SDR", C = v?.frameRate || 0, { audioPreference: w, videoPreference: T } = _, E = this.audioTracksByGroup ||= mu(m), D = -1;
		if (b) {
			if (this.firstSelection !== -1) return this.firstSelection;
			let r = fu(this.codecTiers ||= hu(p, E, t, n), S, e, w, T), { codecSet: i, videoRanges: a, minFramerate: o, minBitrate: s, minIndex: c, preferHDR: l } = r;
			D = c, x = i, S = l ? a[a.length - 1] : a[0], C = o, e = Math.max(e, s), this.log(`picked start tier ${du(r)}`);
		} else x = v?.codecSet, S = v?.videoRange;
		let O = u ? u.duration : l ? l.duration : 0, k = this.bwEstimator.getEstimateTTFB() / 1e3, A = [];
		for (let s = n; s >= t; s--) {
			var j;
			let t = p[s], l = s > f;
			if (!t) continue;
			if ((x && t.codecSet !== x || S && t.videoRange !== S || l && C > t.frameRate || !l && C > 0 && C < t.frameRate || (j = t.supportedResult) != null && (j = j.decodingInfoResults) != null && j.some((e) => e.smooth === !1)) && (!b || s !== D)) {
				A.push(s);
				continue;
			}
			let m = t.details, g = (u ? m?.partTarget : m?.averagetargetduration) || O || 1, v;
			v = l ? o * e : a * e;
			let w = O && r >= O * 2 && i === 0 ? t.averageBitrate : t.maxBitrate, T = this.getTimeToLoadFrag(k, v, w * g, !m || m.live);
			if (v >= w && (s === c || t.loadError === 0 && t.fragmentError === 0 || hr(t, _.errorPenaltyExpireMs)) && (T <= k || !R(T) || y && !this.bitrateTestDelay || T < d)) {
				let e = this.forcedAutoLevel;
				return s !== h && (e === -1 || e !== h) && (A.length && this.trace(`Skipped level(s) ${A.join(",")} of ${n} max with CODECS and VIDEO-RANGE:"${p[A[0]].codecs}" ${p[A[0]].videoRange}; not compatible with "${x}" ${S}`), this.info(`switch candidate:${f}->${s} adjustedbw(${Math.round(v)})-bitrate=${Math.round(v - w)} ttfb:${k.toFixed(1)} avgDuration:${g.toFixed(1)} maxFetchDuration:${d.toFixed(1)} fetchDuration:${T.toFixed(1)} firstSelection:${b} codecSet:${t.codecSet} videoRange:${t.videoRange} hls.loadLevel:${h}`)), b && (this.firstSelection = s), s;
			}
		}
		return -1;
	}
	set nextAutoLevel(e) {
		let t = this.deriveNextAutoLevel(e);
		this._nextAutoLevel !== t && (this.nextAutoLevelKey = "", this._nextAutoLevel = t);
	}
	deriveNextAutoLevel(e) {
		if (!this.hls) return -1;
		let { maxAutoLevel: t, minAutoLevel: n } = this.hls;
		return Math.min(Math.max(e, n), t);
	}
}, ed = { search: function(e, t) {
	let n = 0, r = e.length - 1, i = null, a = null;
	for (; n <= r;) {
		i = (n + r) / 2 | 0, a = e[i];
		let o = t(a);
		if (o > 0) n = i + 1;
		else if (o < 0) r = i - 1;
		else return a;
	}
	return null;
} };
function td(e, t, n) {
	if (t === null || !Array.isArray(e) || !e.length || !R(t) || t < (e[0].programDateTime || 0) || t >= (e[e.length - 1].endProgramDateTime || 0)) return null;
	for (let r = 0; r < e.length; ++r) {
		let i = e[r];
		if (ad(t, n, i)) return i;
	}
	return null;
}
function nd(e, t, n = 0, r = 0, i = .005) {
	let a = null;
	if (e) {
		a = t[1 + e.sn - t[0].sn] || null;
		let r = e.endDTS - n;
		r > 0 && r < 15e-7 && (n += 15e-7), a && e.level !== a.level && a.end <= e.end && (a = t[2 + e.sn - t[0].sn] || null);
	} else n === 0 && t[0].start === 0 && (a = t[0]);
	if (a && ((!e || e.level === a.level) && id(n, r, a) === 0 || rd(a, e, Math.min(i, r)))) return a;
	let o = ed.search(t, id.bind(null, n, r));
	return o && (o !== e || !a) ? o : a;
}
function rd(e, t, n) {
	if (t?.start === 0 && t.level < e.level && (t.endPTS || 0) > 0) {
		let r = t.tagList.reduce((e, t) => (t[0] === "INF" && (e += parseFloat(t[1])), e), n);
		return e.start <= r;
	}
	return !1;
}
function id(e = 0, t = 0, n) {
	if (n.start <= e && n.start + n.duration > e) return 0;
	let r = Math.min(t, n.duration + (n.deltaPTS ? n.deltaPTS : 0));
	return n.start + n.duration - r <= e ? 1 : n.start - r > e && n.start ? -1 : 0;
}
function ad(e, t, n) {
	let r = Math.min(t, n.duration + (n.deltaPTS ? n.deltaPTS : 0)) * 1e3;
	return (n.endProgramDateTime || 0) - r > e;
}
function od(e, t, n) {
	if (e && e.startCC <= t && e.endCC >= t) {
		let r = e.fragments, { fragmentHint: i } = e;
		i && (r = r.concat(i));
		let a;
		return ed.search(r, (e) => e.cc < t ? 1 : e.cc > t ? -1 : (a = e, e.end <= n ? 1 : e.start > n ? -1 : 0)), a || null;
	}
	return null;
}
function sd(e, t) {
	return t === e.endSN && e.fragmentHint ? e.fragmentHint : e.fragments[1 + t - e.startSN] || null;
}
var cd = {
	DoNothing: 0,
	SendEndCallback: 1,
	SendAlternateToPenaltyBox: 2,
	RemoveAlternatePermanently: 3,
	InsertDiscontinuity: 4,
	RetryRequest: 5
}, ld = {
	None: 0,
	MoveAllAlternatesMatchingHost: 1,
	MoveAllAlternatesMatchingHDCP: 2,
	MoveAllAlternatesMatchingKey: 4,
	SwitchToSDR: 8,
	ResetMediaSource: 16
}, ud = class extends ei {
	constructor(e) {
		super("error-controller", e.logger), this.hls = void 0, this.playlistError = 0, this.hls = e, this.registerListeners();
	}
	registerListeners() {
		let e = this.hls;
		e.on(V.ERROR, this.onError, this), e.on(V.MANIFEST_LOADING, this.onManifestLoading, this), e.on(V.LEVEL_UPDATED, this.onLevelUpdated, this);
	}
	unregisterListeners() {
		let e = this.hls;
		e && (e.off(V.ERROR, this.onError, this), e.off(V.ERROR, this.onErrorOut, this), e.off(V.MANIFEST_LOADING, this.onManifestLoading, this), e.off(V.LEVEL_UPDATED, this.onLevelUpdated, this));
	}
	destroy() {
		this.unregisterListeners(), this.hls = null;
	}
	startLoad(e) {}
	stopLoad() {
		this.playlistError = 0;
	}
	getVariantLevelIndex(e) {
		return e?.type === U.MAIN ? e.level : this.getVariantIndex();
	}
	getVariantIndex() {
		var e;
		let t = this.hls, n = t.currentLevel;
		return (e = t.loadLevelObj) != null && e.details || n === -1 ? t.loadLevel : n;
	}
	variantHasKey(e, t) {
		if (e) {
			var n;
			if ((n = e.details) != null && n.hasKey(t)) return !0;
			let r = e.audioGroups;
			if (r) return this.hls.allAudioTracks.filter((e) => r.indexOf(e.groupId) >= 0).some((e) => e.details?.hasKey(t));
		}
		return !1;
	}
	onManifestLoading() {
		this.playlistError = 0;
	}
	onLevelUpdated() {
		this.playlistError = 0;
	}
	onError(e, t) {
		var n;
		if (t.fatal) return;
		let r = this.hls, i = t.context;
		switch (t.details) {
			case B.FRAG_LOAD_ERROR:
			case B.FRAG_LOAD_TIMEOUT:
			case B.KEY_LOAD_ERROR:
			case B.KEY_LOAD_TIMEOUT:
				t.errorAction = this.getFragRetryOrSwitchAction(t);
				return;
			case B.FRAG_PARSING_ERROR: if ((n = t.frag) != null && n.gap) {
				t.errorAction = pd();
				return;
			}
			case B.FRAG_GAP:
			case B.FRAG_DECRYPT_ERROR:
				t.errorAction = this.getFragRetryOrSwitchAction(t), t.errorAction.action = cd.SendAlternateToPenaltyBox;
				return;
			case B.PLAYLIST_UNCHANGED_ERROR:
			case B.LEVEL_EMPTY_ERROR:
			case B.LEVEL_PARSING_ERROR:
				{
					var a;
					let e = t.parent === U.MAIN ? t.level : r.loadLevel;
					t.details === B.LEVEL_EMPTY_ERROR && (a = t.context) != null && (a = a.levelDetails) != null && a.live ? t.errorAction = this.getPlaylistRetryOrSwitchAction(t, e) : (t.levelRetry = !1, t.errorAction = this.getLevelSwitchAction(t, e));
				}
				return;
			case B.LEVEL_LOAD_ERROR:
			case B.LEVEL_LOAD_TIMEOUT:
				typeof i?.level == "number" && (t.errorAction = this.getPlaylistRetryOrSwitchAction(t, i.level));
				return;
			case B.AUDIO_TRACK_LOAD_ERROR:
			case B.AUDIO_TRACK_LOAD_TIMEOUT:
			case B.SUBTITLE_LOAD_ERROR:
			case B.SUBTITLE_TRACK_LOAD_TIMEOUT:
				if (i) {
					let e = r.loadLevelObj;
					e && (i.type === H.AUDIO_TRACK && e.hasAudioGroup(i.groupId) || i.type === H.SUBTITLE_TRACK && e.hasSubtitleGroup(i.groupId)) && (t.errorAction = this.getPlaylistRetryOrSwitchAction(t, r.loadLevel), t.errorAction.action = cd.SendAlternateToPenaltyBox, t.errorAction.flags = ld.MoveAllAlternatesMatchingHost);
				}
				return;
			case B.KEY_SYSTEM_STATUS_OUTPUT_RESTRICTED:
				t.errorAction = {
					action: cd.SendAlternateToPenaltyBox,
					flags: ld.MoveAllAlternatesMatchingHDCP
				};
				return;
			case B.KEY_SYSTEM_SESSION_UPDATE_FAILED:
			case B.KEY_SYSTEM_STATUS_INTERNAL_ERROR:
			case B.KEY_SYSTEM_NO_SESSION:
				t.errorAction = {
					action: cd.SendAlternateToPenaltyBox,
					flags: ld.MoveAllAlternatesMatchingKey
				};
				return;
			case B.BUFFER_ADD_CODEC_ERROR:
			case B.REMUX_ALLOC_ERROR:
			case B.BUFFER_APPEND_ERROR:
				t.errorAction ||= this.getLevelSwitchAction(t, t.level);
				return;
			case B.MEDIA_SOURCE_REQUIRES_RESET:
				t.errorAction ||= this.getLevelSwitchAction(t, t.level), t.errorAction.flags |= ld.ResetMediaSource | ld.SwitchToSDR;
				return;
			case B.INTERNAL_EXCEPTION:
			case B.BUFFER_APPENDING_ERROR:
			case B.BUFFER_APPEND_NO_PROGRESS:
			case B.BUFFER_FULL_ERROR:
			case B.LEVEL_SWITCH_ERROR:
			case B.BUFFER_STALLED_ERROR:
			case B.BUFFER_SEEK_OVER_HOLE:
			case B.BUFFER_NUDGE_ON_STALL:
				t.errorAction = pd();
				return;
		}
		t.type === z.KEY_SYSTEM_ERROR && (t.levelRetry = !1, t.errorAction = pd());
	}
	getPlaylistRetryOrSwitchAction(e, t) {
		let n = ur(this.hls.config.playlistLoadPolicy, e), r = this.playlistError++;
		if (pr(n, r, sr(e), e.response)) return {
			action: cd.RetryRequest,
			flags: ld.None,
			retryConfig: n,
			retryCount: r
		};
		let i = this.getLevelSwitchAction(e, t);
		return n && (i.retryConfig = n, i.retryCount = r), i;
	}
	getFragRetryOrSwitchAction(e) {
		let t = this.hls, n = this.getVariantLevelIndex(e.frag), r = t.levels[n], { fragLoadPolicy: i, keyLoadPolicy: a } = t.config, o = ur(cr(e) ? a : i, e), s = t.levels.reduce((e, t) => e + t.fragmentError, 0);
		if (r && (e.details !== B.FRAG_GAP && r.fragmentError++, !lr(e) && pr(o, s, sr(e), e.response))) return {
			action: cd.RetryRequest,
			flags: ld.None,
			retryConfig: o,
			retryCount: s
		};
		let c = this.getLevelSwitchAction(e, n);
		return o && (c.retryConfig = o, c.retryCount = s), c;
	}
	getLevelSwitchAction(e, t) {
		let n = this.hls;
		t ??= n.loadLevel;
		let r = this.hls.levels[t];
		if (r) {
			let t = e.details;
			r.loadError++, r.loadErrorTime = self.performance.now(), t === B.BUFFER_APPEND_ERROR && r.fragmentError++;
			let o = -1, { levels: s, loadLevel: c, minAutoLevel: l, maxAutoLevel: u } = n;
			!n.autoLevelEnabled && !n.config.preserveManualLevelOnError && (n.loadLevel = -1);
			let d = e.frag?.type, f = (d === U.AUDIO && t === B.FRAG_PARSING_ERROR || e.sourceBufferName === "audio" && dd(e)) && s.some(({ audioCodec: e }) => r.audioCodec !== e), p = e.sourceBufferName === "video" && dd(e) && s.some(({ codecSet: e, audioCodec: t }) => r.codecSet !== e && r.audioCodec === t), { type: m, groupId: h } = e.context ?? {};
			for (let g = s.length; g--;) {
				let _ = (g + c) % s.length;
				if (_ !== c && _ >= l && _ <= u && (s[_].loadError === 0 || hr(s[_], n.config.errorPenaltyExpireMs))) {
					var i, a;
					let n = s[_];
					if (t === B.FRAG_GAP && d === U.MAIN && e.frag) {
						let t = s[_].details;
						if (t) {
							let n = nd(e.frag, t.fragments, e.frag.start);
							if (n != null && n.gap) continue;
						}
					} else if (m === H.AUDIO_TRACK && n.hasAudioGroup(h) || m === H.SUBTITLE_TRACK && n.hasSubtitleGroup(h)) continue;
					else if (d === U.AUDIO && (i = r.audioGroups) != null && i.some((e) => n.hasAudioGroup(e)) || d === U.SUBTITLE && (a = r.subtitleGroups) != null && a.some((e) => n.hasSubtitleGroup(e)) || f && r.audioCodec === n.audioCodec || p && r.codecSet === n.codecSet || !f && r.audioCodec !== n.audioCodec) continue;
					o = _;
					break;
				}
			}
			if (o > -1 && n.loadLevel !== o) return e.levelRetry = !0, this.playlistError = 0, {
				action: cd.SendAlternateToPenaltyBox,
				flags: ld.None,
				nextAutoLevel: o
			};
		}
		return {
			action: cd.SendAlternateToPenaltyBox,
			flags: ld.MoveAllAlternatesMatchingHost
		};
	}
	onErrorOut(e, t) {
		switch (t.errorAction?.action) {
			case cd.DoNothing: break;
			case cd.SendAlternateToPenaltyBox: this.sendAlternateToPenaltyBox(t), !t.errorAction.resolved && t.details !== B.FRAG_GAP && t.details !== B.PLAYLIST_UNCHANGED_ERROR && !fd(t) && (t.fatal = !0);
			case cd.RetryRequest:
		}
		(t.errorAction?.flags || 0) & ld.ResetMediaSource && this.hls.recoverMediaError(), t.fatal && this.hls.stopLoad();
	}
	sendAlternateToPenaltyBox(e) {
		let t = this.hls, n = e.errorAction;
		if (!n) return;
		let r = n.nextAutoLevel;
		if (n.flags === ld.None) this.switchLevel(e, r);
		else if (n.flags & ld.SwitchToSDR) {
			let e = this.hls.levels, t = e.length;
			for (let n = t; n--;) e[n].videoRange === "SDR" ? r === void 0 && (r = n) : (e[n].fragmentError++, e[n].loadError++);
		} else if (n.flags & ld.MoveAllAlternatesMatchingHDCP) {
			let r = this.getVariantLevelIndex(e.frag), i = t.levels[r]?.attrs["HDCP-LEVEL"];
			n.hdcpLevel = i;
			let a = i === "NONE";
			i && !a ? (t.maxHdcpLevel = _l[_l.indexOf(i) - 1], n.resolved = !0, this.warn(`Restricting playback to HDCP-LEVEL of "${t.maxHdcpLevel}" or lower`)) : (a && this.warn("HDCP policy resticted output with HDCP-LEVEL=NONE"), n.flags |= ld.MoveAllAlternatesMatchingKey);
		}
		if (n.flags & ld.MoveAllAlternatesMatchingKey) {
			let t = e.decryptdata;
			if (t) {
				let r = this.hls.levels, i = r.length;
				for (let n = i; n--;) this.variantHasKey(r[n], t) && (this.log(`Banned key found in level ${n} (${r[n].bitrate}bps) or audio group "${r[n].audioGroups?.join(",")}" (${e.frag?.type} fragment) ${ao(t.keyId || [])}`), r[n].fragmentError++, r[n].loadError++, this.log(`Removing level ${n} with key error (${e.error})`), this.hls.removeLevel(n));
				let a = e.frag;
				if (this.hls.levels.length < i) n.resolved = !0;
				else if (a && a.type !== U.MAIN) {
					let e = a.decryptdata;
					e && !t.matches(e) && (n.resolved = !0);
				}
			}
		}
		n.resolved || this.switchLevel(e, r);
	}
	switchLevel(e, t) {
		if (t !== void 0 && e.errorAction && (this.warn(`switching to level ${t} after ${e.details}`), this.hls.nextAutoLevel = t, e.errorAction.resolved = !0, this.hls.nextLoadLevel = this.hls.nextAutoLevel, e.details === B.BUFFER_ADD_CODEC_ERROR && e.mimeType && e.sourceBufferName !== "audiovideo")) {
			let t = hl(e.mimeType), n = this.hls.levels;
			for (let r = n.length; r--;) n[r][`${e.sourceBufferName}Codec`] === t && (this.log(`Removing level ${r} for ${e.details} ("${t}" not supported)`), this.hls.removeLevel(r));
		}
	}
};
function dd(e) {
	let t = e.details;
	return t === B.BUFFER_ADD_CODEC_ERROR || t === B.MEDIA_SOURCE_REQUIRES_RESET || t === B.BUFFER_APPEND_ERROR && !fd(e);
}
function fd(e) {
	return e.details === B.BUFFER_APPEND_ERROR && (e.error.name === "QuotaExceededError" || e.error.name === "InvalidStateError");
}
function pd(e) {
	let t = {
		action: cd.DoNothing,
		flags: ld.None
	};
	return e && (t.resolved = !0), t;
}
var md = /^(\d+)x(\d+)$/, hd = /(.+?)=(".*?"|.*?)(?:,|$)/g, X = class e {
	constructor(t, n) {
		typeof t == "string" && (t = e.parseAttrList(t, n)), G(this, t);
	}
	get clientAttrs() {
		return Object.keys(this).filter((e) => e.substring(0, 2) === "X-");
	}
	decimalInteger(e) {
		let t = parseInt(this[e], 10);
		return t > 2 ** 53 - 1 ? 1e400 : t;
	}
	hexadecimalInteger(e) {
		if (this[e]) {
			let t = (this[e] || "0x").slice(2);
			t = (t.length & 1 ? "0" : "") + t;
			let n = new Uint8Array(t.length / 2);
			for (let e = 0; e < t.length / 2; e++) n[e] = parseInt(t.slice(e * 2, e * 2 + 2), 16);
			return n;
		}
		return null;
	}
	hexadecimalIntegerAsNumber(e) {
		let t = parseInt(this[e], 16);
		return t > 2 ** 53 - 1 ? 1e400 : t;
	}
	decimalFloatingPoint(e) {
		return parseFloat(this[e]);
	}
	optionalFloat(e, t) {
		let n = this[e];
		return n ? parseFloat(n) : t;
	}
	enumeratedString(e) {
		return this[e];
	}
	enumeratedStringList(e, t) {
		let n = this[e];
		return (n ? n.split(/[ ,]+/) : []).reduce((e, t) => (e[t.toLowerCase()] = !0, e), t);
	}
	bool(e) {
		return this[e] === "YES";
	}
	decimalResolution(e) {
		let t = md.exec(this[e]);
		if (t !== null) return {
			width: parseInt(t[1], 10),
			height: parseInt(t[2], 10)
		};
	}
	static parseAttrList(e, t) {
		let n, r = {};
		for (hd.lastIndex = 0; (n = hd.exec(e)) !== null;) {
			let i = n[1].trim(), a = n[2], o = a.indexOf("\"") === 0 && a.lastIndexOf("\"") === a.length - 1, s = !1;
			if (o) a = a.slice(1, -1);
			else switch (i) {
				case "IV":
				case "SCTE35-CMD":
				case "SCTE35-IN":
				case "SCTE35-OUT": s = !0;
			}
			if (!(t && (o || s)) && !s && !o) switch (i) {
				case "CLOSED-CAPTIONS": if (a === "NONE") break;
				case "ALLOWED-CPC":
				case "CLASS":
				case "ASSOC-LANGUAGE":
				case "AUDIO":
				case "BYTERANGE":
				case "CHANNELS":
				case "CHARACTERISTICS":
				case "CODECS":
				case "DATA-ID":
				case "END-DATE":
				case "GROUP-ID":
				case "ID":
				case "IMPORT":
				case "INSTREAM-ID":
				case "KEYFORMAT":
				case "KEYFORMATVERSIONS":
				case "LANGUAGE":
				case "NAME":
				case "PATHWAY-ID":
				case "QUERYPARAM":
				case "RECENTLY-REMOVED-DATERANGES":
				case "SERVER-URI":
				case "STABLE-RENDITION-ID":
				case "STABLE-VARIANT-ID":
				case "START-DATE":
				case "SUBTITLES":
				case "SUPPLEMENTAL-CODECS":
				case "URI":
				case "VALUE":
				case "VIDEO":
				case "X-ASSET-LIST":
				case "X-ASSET-URI": K.warn(`${e}: attribute ${i} is missing quotes`);
			}
			r[i] = a;
		}
		return r;
	}
}, gd = "com.apple.hls.interstitial";
function _d(e) {
	return e !== "ID" && e !== "CLASS" && e !== "CUE" && e !== "START-DATE" && e !== "DURATION" && e !== "END-DATE" && e !== "END-ON-NEXT";
}
function ef(e) {
	return e === "SCTE35-OUT" || e === "SCTE35-IN" || e === "SCTE35-CMD";
}
var tf = class {
	constructor(e, t, n = 0) {
		if (this.attr = void 0, this.tagAnchor = void 0, this.tagOrder = void 0, this._startDate = void 0, this._endDate = void 0, this._dateAtEnd = void 0, this._cue = void 0, this._badValueForSameId = void 0, this.tagAnchor = t?.tagAnchor || null, this.tagOrder = t?.tagOrder ?? n, t) {
			let n = t.attr;
			for (let t in n) if (Object.prototype.hasOwnProperty.call(e, t) && e[t] !== n[t]) {
				K.warn(`DATERANGE tag attribute: "${t}" does not match for tags with ID: "${e.ID}"`), this._badValueForSameId = t;
				break;
			}
			e = G(new X({}), n, e);
		}
		if (this.attr = e, t ? (this._startDate = t._startDate, this._cue = t._cue, this._endDate = t._endDate, this._dateAtEnd = t._dateAtEnd) : this._startDate = new Date(e["START-DATE"]), "END-DATE" in e) {
			let n = t?.endDate || new Date(e["END-DATE"]);
			R(n.getTime()) && (this._endDate = n);
		}
	}
	get id() {
		return this.attr.ID;
	}
	get class() {
		return this.attr.CLASS;
	}
	get cue() {
		let e = this._cue;
		return e === void 0 ? this._cue = this.attr.enumeratedStringList(this.attr.CUE ? "CUE" : "X-CUE", {
			pre: !1,
			post: !1,
			once: !1
		}) : e;
	}
	get startTime() {
		let { tagAnchor: e } = this;
		return e === null || e.programDateTime === null ? (K.warn(`Expected tagAnchor Fragment with PDT set for DateRange "${this.id}": ${e}`), NaN) : e.start + (this.startDate.getTime() - e.programDateTime) / 1e3;
	}
	get startDate() {
		return this._startDate;
	}
	get endDate() {
		let e = this._endDate || this._dateAtEnd;
		if (e) return e;
		let t = this.duration;
		return t === null ? null : this._dateAtEnd = new Date(this._startDate.getTime() + t * 1e3);
	}
	get duration() {
		if ("DURATION" in this.attr) {
			let e = this.attr.decimalFloatingPoint("DURATION");
			if (R(e)) return e;
		} else if (this._endDate) return (this._endDate.getTime() - this._startDate.getTime()) / 1e3;
		return null;
	}
	get plannedDuration() {
		return "PLANNED-DURATION" in this.attr ? this.attr.decimalFloatingPoint("PLANNED-DURATION") : null;
	}
	get endOnNext() {
		return this.attr.bool("END-ON-NEXT");
	}
	get isInterstitial() {
		return this.class === gd;
	}
	get isValid() {
		return !!this.id && !this._badValueForSameId && R(this.startDate.getTime()) && (this.duration === null || this.duration >= 0) && (!this.endOnNext || !!this.class) && (!this.attr.CUE || !this.cue.pre && !this.cue.post || this.cue.pre !== this.cue.post) && (!this.isInterstitial || "X-ASSET-URI" in this.attr || "X-ASSET-LIST" in this.attr);
	}
	get invalidReason() {
		return this.id ? this._badValueForSameId ? `Date range ${this._badValueForSameId} mismatch` : R(this.startDate.getTime()) ? this.isInterstitial && !("X-ASSET-URI" in this.attr || "X-ASSET-LIST" in this.attr) ? "Interstitial Date range missing X-ASSET-(LIST|URI)" : this.isValid ? null : "Unknown (check DURATION(|END|NEXT), CLASS, and CUE)" : "Date range invalid start date" : "Missing ID";
	}
}, nf = 10, rf = class {
	constructor(e) {
		this.PTSKnown = !1, this.alignedSliding = !1, this.averagetargetduration = void 0, this.endCC = 0, this.endSN = 0, this.fragments = void 0, this.fragmentHint = void 0, this.partList = null, this.dateRanges = void 0, this.dateRangeTagCount = 0, this.live = !0, this.iframesOnly = !1, this.requestScheduled = -1, this.ageHeader = 0, this.advancedDateTime = void 0, this.updated = !0, this.advanced = !0, this.misses = 0, this.startCC = 0, this.startSN = 0, this.startTimeOffset = null, this.targetduration = 0, this.totalduration = 0, this.type = null, this.url = void 0, this.m3u8 = "", this.version = null, this.canBlockReload = !1, this.canSkipUntil = 0, this.canSkipDateRanges = !1, this.skippedSegments = 0, this.recentlyRemovedDateranges = void 0, this.partHoldBack = 0, this.holdBack = 0, this.partTarget = 0, this.preloadHint = void 0, this.renditionReports = void 0, this.tuneInGoal = 0, this.deltaUpdateFailed = void 0, this.driftStartTime = 0, this.driftEndTime = 0, this.driftStart = 0, this.driftEnd = 0, this.encryptedFragments = void 0, this.playlistParsingError = null, this.variableList = null, this.hasVariableRefs = !1, this.appliedTimelineOffset = void 0, this.fragments = [], this.encryptedFragments = [], this.dateRanges = {}, this.url = e;
	}
	reloaded(e) {
		if (!e) {
			this.advanced = !0, this.updated = !0;
			return;
		}
		let t = this.lastPartSn - e.lastPartSn, n = this.lastPartIndex - e.lastPartIndex;
		this.updated = this.endSN !== e.endSN || !!n || !!t || !this.live, this.advanced = this.endSN > e.endSN || t > 0 || t === 0 && n > 0, this.misses = this.updated || this.advanced ? 0 : e.misses + 1;
	}
	hasKey(e) {
		return this.encryptedFragments.some((t) => {
			let n = t.decryptdata;
			return !!(n ||= (t.setKeyFormat(e.keyFormat), t.decryptdata)) && e.matches(n);
		});
	}
	get hasProgramDateTime() {
		return this.fragments.length ? R(this.fragments[this.fragments.length - 1].programDateTime) : !1;
	}
	get levelTargetDuration() {
		return this.averagetargetduration || this.targetduration || nf;
	}
	get drift() {
		let e = this.driftEndTime - this.driftStartTime;
		return e > 0 ? (this.driftEnd - this.driftStart) * 1e3 / e : 1;
	}
	get edge() {
		return this.partEnd || this.fragmentEnd;
	}
	get partEnd() {
		var e;
		return (e = this.partList) != null && e.length ? this.partList[this.partList.length - 1].end : this.fragmentEnd;
	}
	get fragmentEnd() {
		return this.fragments.length ? this.fragments[this.fragments.length - 1].end : 0;
	}
	get fragmentStart() {
		return this.fragments.length ? this.fragments[0].start : 0;
	}
	get age() {
		return this.advancedDateTime ? Math.max(Date.now() - this.advancedDateTime, 0) / 1e3 : 0;
	}
	get lastPartIndex() {
		var e;
		return (e = this.partList) != null && e.length ? this.partList[this.partList.length - 1].index : -1;
	}
	get maxPartIndex() {
		let e = this.partList;
		if (e) {
			let t = this.lastPartIndex;
			if (t !== -1) {
				for (let n = e.length; n--;) if (e[n].index > t) return e[n].index;
				return t;
			}
		}
		return 0;
	}
	get lastPartSn() {
		var e;
		return (e = this.partList) != null && e.length ? this.partList[this.partList.length - 1].fragment.sn : this.endSN;
	}
	get expired() {
		if (this.live && this.advancedDateTime !== void 0 && this.misses < 3) {
			let e = this.partEnd - this.fragmentStart;
			return this.age > Math.max(e, this.totalduration) + this.levelTargetDuration;
		}
		return !1;
	}
	get partsExpired() {
		return this.live && this.partTarget && this.advancedDateTime !== void 0 && this.misses < 3 ? this.age > (this.partHoldBack || this.partTarget * 3) * 1.5 : !1;
	}
};
function af(e, t) {
	return e.length === t.length && !e.some((e, n) => e !== t[n]);
}
function of(e, t) {
	return !e && !t ? !0 : !e || !t ? !1 : af(e, t);
}
var sf = {
	cbc: 0,
	ctr: 1
};
function cf(e) {
	return e === "AES-128" || e === "AES-256" || e === "AES-256-CTR";
}
function lf(e) {
	switch (e) {
		case "AES-128":
		case "AES-256": return sf.cbc;
		case "AES-256-CTR": return sf.ctr;
		default: throw Error(`invalid full segment method ${e}`);
	}
}
var uf = {}, df = class e {
	static clearKeyUriToKeyIdMap() {
		uf = {};
	}
	static setKeyIdForUri(e, t) {
		uf[e] = t;
	}
	static addKeyIdForUri(e) {
		let t = Object.keys(uf).length % (2 ** 53 - 1), n = /* @__PURE__ */ new Uint8Array(16);
		return new DataView(n.buffer, 12, 4).setUint32(0, t), uf[e] = n, n;
	}
	constructor(e, t, n, r = [1], i = null, a) {
		this.uri = void 0, this.method = void 0, this.keyFormat = void 0, this.keyFormatVersions = void 0, this.encrypted = void 0, this.isCommonEncryption = void 0, this.iv = null, this.key = null, this.keyId = null, this.pssh = null, this.scheme = void 0, this.method = e, this.uri = t, this.keyFormat = n, this.keyFormatVersions = r, this.iv = i, this.encrypted = e ? e !== "NONE" : !1, this.isCommonEncryption = this.encrypted && !cf(e), a != null && a.startsWith("0x") && (this.keyId = new Uint8Array(oo(a)));
	}
	matches(e) {
		return e.uri === this.uri && e.method === this.method && e.encrypted === this.encrypted && e.keyFormat === this.keyFormat && af(e.keyFormatVersions, this.keyFormatVersions) && of(e.iv, this.iv) && of(e.keyId, this.keyId);
	}
	isSupported() {
		if (this.method) {
			if (cf(this.method) || this.method === "NONE") return !0;
			if (this.keyFormat === "identity") return this.method === "SAMPLE-AES";
		}
		return !1;
	}
	getDecryptData(t, n) {
		if (!this.encrypted || !this.uri) return null;
		if (cf(this.method)) {
			let n = this.iv;
			return n ||= (typeof t != "number" && (K.warn(`missing IV for initialization segment with method="${this.method}" - compliance issue`), t = 0), ff(t)), new e(this.method, this.uri, "identity", this.keyFormatVersions, n);
		}
		return this;
	}
};
function ff(e) {
	let t = /* @__PURE__ */ new Uint8Array(16);
	for (let n = 12; n < 16; n++) t[n] = e >> 8 * (15 - n) & 255;
	return t;
}
var pf = /#EXT-X-STREAM-INF:([^\r\n]*)(?:[\r\n](?:#[^\r\n]*)?)*([^\r\n]+)|#EXT-X-(I-FRAME-STREAM-INF|SESSION-DATA|SESSION-KEY|DEFINE|CONTENT-STEERING|START):([^\r\n]*)(?:[\r\n]+|$)/g, mf = /#EXT-X-MEDIA:(.*)/g, hf = /^#EXT(?:INF|-X-TARGETDURATION):/m, gf = /* @__PURE__ */ RegExp("#EXTINF:\\s*(\\d+(?:\\.\\d*)?|\\.\\d+)?(?:,(.*)\\s+)?|(?!#) *(\\S[^\\r\\n]*)|#.*", "g"), _f = /* @__PURE__ */ RegExp("#EXT-X-(PROGRAM-DATE-TIME|BYTERANGE|DATERANGE|DEFINE|KEY|MAP|PART|PART-INF|PLAYLIST-TYPE|PRELOAD-HINT|RENDITION-REPORT|SERVER-CONTROL|SKIP|START):(.+)|#EXT-X-(BITRATE|DISCONTINUITY-SEQUENCE|MEDIA-SEQUENCE|TARGETDURATION|VERSION): *(\\d+)|#EXT-X-(DISCONTINUITY|ENDLIST|GAP|INDEPENDENT-SEGMENTS|I-FRAMES-ONLY)|(#)([^:]*):(.*)|(#)(.*)(?:.*)\\r?\\n?"), ep = class e {
	static findGroup(e, t) {
		for (let n = 0; n < e.length; n++) {
			let r = e[n];
			if (r.id === t) return r;
		}
	}
	static resolve(e, t) {
		return dn.buildAbsoluteURL(t, e, { alwaysNormalize: !0 });
	}
	static isMediaPlaylist(e) {
		return hf.test(e);
	}
	static parseMasterPlaylist(t, n) {
		let r = {
			contentSteering: null,
			levels: [],
			iframeVariants: [],
			playlistParsingError: null,
			sessionData: null,
			sessionKeys: null,
			startTimeOffset: null,
			variableList: null,
			hasVariableRefs: !1
		}, i = [], a;
		if (pf.lastIndex = 0, !t.startsWith("#EXTM3U")) return r.playlistParsingError = /* @__PURE__ */ Error("no EXTM3U delimiter"), r;
		for (; (a = pf.exec(t)) != null;) if (a[1]) {
			let e = tp(new X(a[1], r), a[2], n, r, i);
			e && r.levels.push(e);
		} else if (a[3]) {
			let t = a[3], o = a[4];
			switch (t) {
				case "I-FRAME-STREAM-INF":
					{
						let e = new X(o, r), t = tp(e, e.URI, n, r, i, !0);
						t && r.iframeVariants.push(t);
					}
					break;
				case "SESSION-DATA": {
					let e = new X(o, r), t = e["DATA-ID"];
					t && (r.sessionData === null && (r.sessionData = {}), r.sessionData[t] = e);
					break;
				}
				case "SESSION-KEY": {
					let e = ip(o, n, r);
					e.encrypted && e.isSupported() ? (r.sessionKeys === null && (r.sessionKeys = []), r.sessionKeys.push(e)) : K.warn(`[Keys] Ignoring invalid EXT-X-SESSION-KEY tag: "${o}"`);
					break;
				}
				case "DEFINE": break;
				case "CONTENT-STEERING": {
					let t = new X(o, r);
					r.contentSteering = {
						uri: e.resolve(t["SERVER-URI"], n),
						pathwayId: t["PATHWAY-ID"] || "."
					};
					break;
				}
				case "START": r.startTimeOffset = ap(o);
			}
		}
		return r.levels = i.length > 0 && i.length < r.levels.length ? i : r.levels, r.levels.length === 0 && (r.playlistParsingError = /* @__PURE__ */ Error("no levels found in manifest")), r;
	}
	static parseMasterPlaylistMedia(t, n, r) {
		let i, a = {}, o = r.levels, s = {
			AUDIO: o.map((e) => ({
				id: e.attrs.AUDIO,
				audioCodec: e.audioCodec
			})),
			SUBTITLES: o.map((e) => ({
				id: e.attrs.SUBTITLES,
				textCodec: e.textCodec
			})),
			"CLOSED-CAPTIONS": []
		}, c = 0;
		for (mf.lastIndex = 0; (i = mf.exec(t)) !== null;) {
			let t = new X(i[1], r), o = t.TYPE;
			if (o) {
				let r = s[o], i = a[o] || [];
				a[o] = i;
				let l = t.LANGUAGE, u = t["ASSOC-LANGUAGE"], d = t.CHANNELS, f = t.CHARACTERISTICS, p = t["INSTREAM-ID"], m = {
					attrs: t,
					bitrate: 0,
					id: c++,
					groupId: t["GROUP-ID"] || "",
					name: t.NAME || l || "",
					type: o,
					default: t.bool("DEFAULT"),
					autoselect: t.bool("AUTOSELECT"),
					forced: t.bool("FORCED"),
					lang: l,
					url: t.URI ? e.resolve(t.URI, n) : ""
				};
				if (u && (m.assocLang = u), d && (m.channels = d), f && (m.characteristics = f), p && (m.instreamId = p), r != null && r.length) {
					let t = e.findGroup(r, m.groupId) || r[0];
					sp(m, t, "audioCodec"), sp(m, t, "textCodec");
				}
				i.push(m);
			}
		}
		return a;
	}
	static parseLevelPlaylist(e, t, n, r, i, a) {
		let o = { url: t }, s = new rf(t), c = s.fragments, l = [], u = null, d = 0, f = 0, p = 0, m = 0, h = 0, g = null, _ = new _n(r, o), v, y, b, x = -1, S = !1, C = null, w;
		if (gf.lastIndex = 0, s.m3u8 = e, s.hasVariableRefs = !1, gf.exec(e)?.[0] !== "#EXTM3U") return s.playlistParsingError = /* @__PURE__ */ Error("Missing format identifier #EXTM3U"), s;
		for (; (v = gf.exec(e)) !== null;) {
			S && (S = !1, _ = new _n(r, o), _.playlistOffset = p, _.setStart(p), _.sn = d, _.cc = m, h && (_.bitrate = h), _.level = n, u && (_.initSegment = u, u.rawProgramDateTime && (_.rawProgramDateTime = u.rawProgramDateTime, u.rawProgramDateTime = null), C &&= (_.setByteRange(C), null)));
			let e = v[1];
			if (e) {
				_.duration = parseFloat(e);
				let t = (" " + v[2]).slice(1);
				_.title = t || null, _.tagList.push(t ? [
					"INF",
					e,
					t
				] : ["INF", e]);
			} else if (v[3]) {
				if (R(_.duration)) {
					_.playlistOffset = p, _.setStart(p), b && dp(_, b, s), _.sn = d, _.level = n, _.cc = m;
					let e = (" " + v[3]).slice(1);
					_.relurl = e, lp(_, g, l), g = _, p += _.duration, d++, f = 0;
					let t = _.byteRange;
					if (t.length === 2 && (_.bitrate = (t[1] - t[0]) * 8 / _.duration | 0), s.iframesOnly && t[0] && u?.cc !== m) {
						let e = new _n(r, o);
						e.relurl = _.relurl, e.setByteRange(`${Math.min(t[0], 1316)}@0`), e.level = n, e.sn = "initSegment", b && (e.levelkeys = b, b.identity && (e._decryptdata = b.identity.getDecryptData(0))), u = e, _.initSegment = u;
					}
					c.push(_), S = !0;
				}
			} else {
				if (!(v = v[0].match(_f))) {
					K.warn("No matches on slow regex match for level playlist!");
					continue;
				}
				for (y = 1; y < v.length && v[y] === void 0; y++);
				let e = (" " + v[y]).slice(1), i = (" " + v[y + 1]).slice(1), a = v[y + 2] ? (" " + v[y + 2]).slice(1) : null;
				switch (e) {
					case "BYTERANGE":
						g ? _.setByteRange(i, g) : _.setByteRange(i);
						break;
					case "PROGRAM-DATE-TIME":
						_.rawProgramDateTime = i, _.tagList.push(["PROGRAM-DATE-TIME", i]), x === -1 && (x = c.length);
						break;
					case "PLAYLIST-TYPE":
						s.type && fp(s, e, v), s.type = i.toUpperCase();
						break;
					case "MEDIA-SEQUENCE":
						s.startSN === 0 ? g !== null && pp(s, e, v) : fp(s, e, v), s.startSN = parseInt(i), d = s.startSN + s.skippedSegments;
						break;
					case "SKIP": {
						s.skippedSegments && fp(s, e, v);
						let t = new X(i, s), n = t.decimalInteger("SKIPPED-SEGMENTS");
						if (R(n)) {
							s.skippedSegments += n;
							for (let e = n; e--;) c.push(null);
							d += n;
						}
						let r = t.enumeratedString("RECENTLY-REMOVED-DATERANGES");
						r && (s.recentlyRemovedDateranges = (s.recentlyRemovedDateranges || []).concat(r.split("	")));
						break;
					}
					case "TARGETDURATION":
						s.targetduration !== 0 && fp(s, e, v), s.targetduration = Math.max(parseInt(i), 1);
						break;
					case "VERSION":
						s.version !== null && fp(s, e, v), s.version = parseInt(i);
						break;
					case "INDEPENDENT-SEGMENTS": break;
					case "I-FRAMES-ONLY":
						s.iframesOnly = !0;
						break;
					case "ENDLIST":
						s.live || fp(s, e, v), s.live = !1;
						break;
					case "#":
						(i || a) && _.tagList.push(a ? [i, a] : [i]);
						break;
					case "DISCONTINUITY":
						m++, _.tagList.push(["DIS"]);
						break;
					case "GAP":
						_.gap = !0, _.tagList.push([e]);
						break;
					case "BITRATE":
						_.tagList.push([e, i]), h = parseInt(i) * 1e3, R(h) ? _.bitrate = h : h = 0;
						break;
					case "DATERANGE": {
						let e = new X(i, s), t = new tf(e, s.dateRanges[e.ID], s.dateRangeTagCount);
						s.dateRangeTagCount++, t.isValid || s.skippedSegments ? s.dateRanges[t.id] = t : K.log(`Ignoring invalid DATERANGE tag: ${t.invalidReason}: ${i}`), _.tagList.push(["EXT-X-DATERANGE", i]);
						break;
					}
					case "DEFINE": break;
					case "DISCONTINUITY-SEQUENCE":
						s.startCC !== 0 && fp(s, e, v), s.startCC = m = parseInt(i), c.forEach((e) => e && (e.cc = m));
						break;
					case "KEY": {
						let e = ip(i, t, s);
						if (e.isSupported()) {
							if (e.method === "NONE") {
								b = void 0;
								break;
							}
							b ||= {};
							let t = b[e.keyFormat];
							t != null && t.matches(e) || (t && (b = G({}, b)), b[e.keyFormat] = e);
						} else K.warn(`[Keys] Ignoring unsupported EXT-X-KEY tag: "${i}" (light build)`);
						break;
					}
					case "START":
						s.startTimeOffset = ap(i);
						break;
					case "MAP": {
						let e = new X(i, s);
						if (_.duration) {
							let t = new _n(r, o);
							up(t, e, n, b), u = t, _.initSegment = u, u.rawProgramDateTime && !_.rawProgramDateTime && (_.rawProgramDateTime = u.rawProgramDateTime);
						} else {
							let t = _.byteRangeEndOffset;
							if (t) {
								let e = _.byteRangeStartOffset;
								C = `${t - e}@${e}`;
							} else C = null;
							up(_, e, n, b), u = _, S = !0;
						}
						u.cc = m;
						break;
					}
					case "SERVER-CONTROL":
						w && fp(s, e, v), w = new X(i), s.canBlockReload = w.bool("CAN-BLOCK-RELOAD"), s.canSkipUntil = w.optionalFloat("CAN-SKIP-UNTIL", 0), s.canSkipDateRanges = s.canSkipUntil > 0 && w.bool("CAN-SKIP-DATERANGES"), s.partHoldBack = w.optionalFloat("PART-HOLD-BACK", 0), s.holdBack = w.optionalFloat("HOLD-BACK", 0);
						break;
					case "PART-INF":
						s.partTarget && fp(s, e, v), s.partTarget = new X(i).decimalFloatingPoint("PART-TARGET");
						break;
					case "PART": {
						let e = s.partList;
						e ||= s.partList = [];
						let t = f > 0 ? e[e.length - 1] : void 0, n = f++, r = new er(new X(i, s), _, o, n, t);
						e.push(r), _.duration += r.duration;
						break;
					}
					case "PRELOAD-HINT":
						s.preloadHint = new X(i, s);
						break;
					case "RENDITION-REPORT": {
						let e = new X(i, s);
						s.renditionReports = s.renditionReports || [], s.renditionReports.push(e);
						break;
					}
					default: K.warn(`line parsed but not handled: ${v}`);
				}
			}
		}
		g && !g.relurl ? (c.pop(), p -= g.duration, s.partList && (s.fragmentHint = g)) : s.partList && (lp(_, g, l), _.cc = m, s.fragmentHint = _, b && dp(_, b, s)), s.targetduration || (s.playlistParsingError = /* @__PURE__ */ Error("Missing Target Duration"));
		let T = c.length, E = c[0], D = c[T - 1];
		if ((p += s.skippedSegments * s.targetduration) > 0 && T && D) {
			s.averagetargetduration = p / T;
			let e = D.sn;
			s.endSN = e === "initSegment" ? 0 : e, s.live || (D.endList = !0), x > 0 && (cp(c, x, x > T - 1 ? _ : null), E && l.unshift(E));
		}
		return s.fragmentHint && (p += s.fragmentHint.duration), s.totalduration = p, l.length && s.dateRangeTagCount && E && np(l, s), s.endCC = m, s;
	}
};
function tp(e, t, n, r, i, a) {
	var o;
	if (t === void 0) return null;
	let s = t, c = {
		attrs: e,
		bitrate: e.decimalInteger("BANDWIDTH") || e.decimalInteger("AVERAGE-BANDWIDTH"),
		name: e.NAME,
		url: ep.resolve(s, n)
	}, l = e.decimalResolution("RESOLUTION");
	l && (c.width = l.width, c.height = l.height), op(e.CODECS, c);
	let u = e["SUPPLEMENTAL-CODECS"];
	return u && (c.supplemental = {}, op(u, c.supplemental)), (o = c.unknownCodecs) != null && o.length || i.push(c), a && (c.iframes = !0), c;
}
function np(e, t) {
	let n = e.length;
	if (!n) {
		if (t.hasProgramDateTime) {
			let r = t.fragments[t.fragments.length - 1];
			e.push(r), n++;
		} else return;
	}
	let r = e[n - 1], i = t.live ? 1e400 : t.totalduration, a = Object.keys(t.dateRanges);
	for (let o = a.length; o--;) {
		let s = t.dateRanges[a[o]], c = s.startDate.getTime();
		s.tagAnchor = r.ref;
		for (let r = n; r-- && !(e[r]?.sn < t.startSN);) {
			let n = rp(t, c, e, r, i);
			if (n) {
				s.tagAnchor = n.ref;
				break;
			}
		}
	}
}
function rp(e, t, n, r, i) {
	let a = n[r];
	if (a) {
		let o = a.programDateTime;
		if ((t >= o || r === 0) && t <= o + ((n[r + 1]?.start || i) - a.start) * 1e3) {
			let i = a.sn - e.startSN, o = e.fragments;
			if (i >= 0 && i < o.length) {
				if (o.length > n.length) {
					let a = n[r + 1] || o[o.length - 1], s = Math.min(a.sn - e.startSN, o.length - 1);
					for (let e = s; e > i; e--) {
						let n = o[e].programDateTime;
						if (t >= n && t < n + o[e].duration * 1e3) return o[e];
					}
				}
				return o[i];
			}
		}
	}
	return null;
}
function ip(e, t, n) {
	let r = new X(e, n), i = r.METHOD ?? "", a = r.URI, o = r.hexadecimalInteger("IV"), s = r.KEYFORMATVERSIONS, c = r.KEYFORMAT ?? "identity";
	return a && r.IV && !o && K.error(`Invalid IV: ${r.IV}`), new df(i, a ? ep.resolve(a, t) : "", c, (s || "1").split("/").map(Number).filter(Number.isFinite), o, r.KEYID);
}
function ap(e) {
	let t = new X(e).decimalFloatingPoint("TIME-OFFSET");
	return R(t) ? t : null;
}
function op(e, t) {
	let n = (e || "").split(/[ ,]+/).filter((e) => e);
	[
		"video",
		"audio",
		"text",
		"image"
	].forEach((e) => {
		let r = n.filter((t) => el(t, e));
		r.length && (t[`${e}Codec`] = r.map((e) => e.split("/")[0]).join(","), n = n.filter((e) => r.indexOf(e) === -1));
	}), t.unknownCodecs = n;
}
function sp(e, t, n) {
	let r = t[n];
	r && (e[n] = r);
}
function cp(e, t, n) {
	if (n ||= e[t]) for (let r = t; r--;) {
		let t = e[r];
		if (!t) return;
		t.programDateTime = n.programDateTime - t.duration * 1e3, n = t;
	}
}
function lp(e, t, n) {
	e.rawProgramDateTime ? n.push(e) : t != null && t.programDateTime && (e.programDateTime = t.endProgramDateTime);
}
function up(e, t, n, r) {
	e.relurl = t.URI, t.BYTERANGE && e.setByteRange(t.BYTERANGE), e.level = n, e.sn = "initSegment", r && (e.levelkeys = r), e.initSegment = null;
}
function dp(e, t, n) {
	e.levelkeys = t;
	let { encryptedFragments: r } = n;
	(!r.length || r[r.length - 1].levelkeys !== t) && Object.keys(t).some((e) => t[e].isCommonEncryption) && r.push(e);
}
function fp(e, t, n) {
	e.playlistParsingError = /* @__PURE__ */ Error(`#EXT-X-${t} must not appear more than once (${n[0]})`);
}
function pp(e, t, n) {
	e.playlistParsingError = /* @__PURE__ */ Error(`#EXT-X-${t} must appear before the first Media Segment (${n[0]})`);
}
function mp(e, t) {
	let n = t.startPTS;
	if (R(n)) {
		let r = 0, i;
		t.sn > e.sn ? (r = n - e.start, i = e) : (r = e.start - n, i = t), i.duration !== r && i.setDuration(r);
	} else t.sn > e.sn ? e.cc === t.cc && e.minEndPTS ? t.setStart(e.start + (e.minEndPTS - e.start)) : t.setStart(e.start + e.duration) : t.setStart(Math.max(e.start - t.duration, 0));
}
function hp(e, t, n, r, i, a, o, s) {
	r - n <= 0 && (s.warn("Fragment should have a positive duration", t), r = n + t.duration, a = i + t.duration);
	let c = n, l = r, u = t.startPTS, d = t.endPTS;
	if (R(u)) {
		let o = Math.abs(u - n);
		e && o > e.totalduration ? s.warn(`media timestamps and playlist times differ by ${o}s for level ${t.level} ${e.url}`) : t.deltaPTS = R(t.deltaPTS) ? Math.max(o, t.deltaPTS) : o, c = Math.max(n, u), n = Math.min(n, u), i = t.startDTS === void 0 ? i : Math.min(i, t.startDTS), l = Math.min(r, d), r = Math.max(r, d), a = t.endDTS === void 0 ? a : Math.max(a, t.endDTS);
	}
	let f = n - t.start;
	return t.start !== 0 && t.setStart(n), t.setDuration(r - t.start), t.startPTS = n, t.maxStartPTS = c, t.startDTS = i, t.endPTS = r, t.minEndPTS = l, t.endDTS = a, gp(e, t, f);
}
function gp(e, t, n) {
	let r = t.sn;
	if (!e || r < e.startSN || r > (e.fragmentHint?.sn || e.endSN)) return 0;
	let i, a = r - e.startSN, o = e.fragments;
	for (o[a] = t, i = a; i > 0; i--) mp(o[i], o[i - 1]);
	for (i = a; i < o.length - 1; i++) mp(o[i], o[i + 1]);
	return e.fragmentHint && mp(o[o.length - 1], e.fragmentHint), e.PTSKnown = e.alignedSliding = !0, n;
}
function _p(e, t, n) {
	if (e === t) return;
	let r = null, i = e.fragments;
	for (let e = i.length - 1; e >= 0; e--) {
		let t = i[e].initSegment;
		if (t) {
			r = t;
			break;
		}
	}
	e.fragmentHint && delete e.fragmentHint.endPTS;
	let a;
	nm(e, t, (e, n, i, o) => {
		if (n.cc !== e.cc && (e.cc > n.cc || t.skippedSegments)) {
			let r = e.cc - n.cc;
			for (let e = i; e < o.length; e++) o[e].cc += r;
			t.endCC = o[o.length - 1].cc;
		}
		R(e.startPTS) && R(e.endPTS) && (n.setStart(n.startPTS = e.startPTS), n.startDTS = e.startDTS, n.maxStartPTS = e.maxStartPTS, n.endPTS = e.endPTS, n.endDTS = e.endDTS, n.minEndPTS = e.minEndPTS, n.setDuration(e.endPTS - e.startPTS), n.duration && (a = n), t.PTSKnown = t.alignedSliding = !0), e.hasStreams && (n.elementaryStreams = e.elementaryStreams), n.loader = e.loader, n.gap = e.gap || n.gap, e.hasStats && (n.stats = e.stats), e.initSegment && (n.initSegment = e.initSegment, r = e.initSegment);
	});
	let o = t.fragments, s = t.fragmentHint ? o.concat(t.fragmentHint) : o;
	if (r && s.forEach((e) => {
		e && (!e.initSegment || e.initSegment.relurl === r?.relurl) && (e.initSegment = r);
	}), t.skippedSegments) {
		if (t.deltaUpdateFailed = o.some((e) => !e), t.deltaUpdateFailed) {
			n.warn("[level-helper] Previous playlist missing segments skipped in delta playlist");
			for (let e = t.skippedSegments; e--;) o.shift();
			t.startSN = o[0].sn;
		} else {
			t.canSkipDateRanges && (t.dateRanges = em(e.dateRanges, t, n));
			let r = e.fragments.filter((e) => e.rawProgramDateTime);
			if (e.hasProgramDateTime && !t.hasProgramDateTime) for (let e = 1; e < s.length; e++) s[e].programDateTime === null && lp(s[e], s[e - 1], r);
			np(r, t);
		}
		t.endCC = o[o.length - 1].cc;
	} else if (t.startSN > e.endSN && o[0].cc < e.endCC) {
		let n = e.endCC - o[0].cc;
		s.forEach((e) => {
			e.cc += n;
		}), t.endCC += n;
	}
	if (t.startCC ||= sm(e, t.startSN - 1)?.cc ?? o[0].cc, tm(e.partList, t.partList, (e, t) => {
		t.elementaryStreams = e.elementaryStreams, t.stats = e.stats, t.gap = e.gap || t.gap;
	}), a) {
		let e = t.iframesOnly && a.type === U.MAIN;
		hp(t, a, a.startPTS, a.endPTS, a.startDTS, a.endDTS, e, n);
	} else im(e, t);
	o.length && (t.totalduration = t.edge - o[0].start), t.driftStartTime = e.driftStartTime, t.driftStart = e.driftStart;
	let c = t.advancedDateTime;
	if (t.advanced && c) {
		let e = t.edge;
		t.driftStart ||= (t.driftStartTime = c, e), t.driftEndTime = c, t.driftEnd = e;
	} else t.driftEndTime = e.driftEndTime, t.driftEnd = e.driftEnd, t.advancedDateTime = e.advancedDateTime;
	t.requestScheduled === -1 && (t.requestScheduled = e.requestScheduled);
}
function em(e, t, n) {
	let { dateRanges: r, recentlyRemovedDateranges: i } = t, a = G({}, e);
	i && i.forEach((e) => {
		delete a[e];
	});
	let o = Object.keys(a).length;
	return o ? (Object.keys(r).forEach((e) => {
		let t = a[e], i = new tf(r[e].attr, t);
		i.isValid ? (a[e] = i, t || (i.tagOrder += o)) : n.warn(`Ignoring invalid Playlist Delta Update DATERANGE tag: "${du(r[e].attr)}"`);
	}), a) : r;
}
function tm(e, t, n) {
	if (e && t) {
		let r = 0;
		for (let i = 0, a = e.length; i < a; i++) {
			let a = e[i], o = t[i + r];
			a && o && a.index === o.index && a.fragment.sn === o.fragment.sn ? n(a, o) : r--;
		}
	}
}
function nm(e, t, n) {
	var r;
	let i = t.skippedSegments, a = Math.max(e.startSN, t.startSN) - t.startSN, o = +!!e.fragmentHint + (i ? t.endSN : Math.min(e.endSN, t.endSN)) - t.startSN, s = t.startSN - e.startSN, c = t.fragmentHint ? t.fragments.concat(t.fragmentHint) : t.fragments, l = (r = e.fragmentHint) != null && r.duration ? e.fragments.concat(e.fragmentHint) : e.fragments;
	for (let r = a; r <= o; r++) {
		let a = l[s + r], o = c[r];
		if (i && !o && a && (o = t.fragments[r] = a), a && o) {
			n(a, o, r, c);
			let i = a.relurl, s = o.relurl;
			if (i && dm(i, s)) {
				t.playlistParsingError = rm(`media sequence mismatch ${o.sn}:`, e, t, a, o);
				return;
			}
			if (a.cc !== o.cc) {
				t.playlistParsingError = rm(`discontinuity sequence mismatch (${a.cc}!=${o.cc})`, e, t, a, o);
				return;
			}
		}
	}
}
function rm(e, t, n, r, i) {
	return /* @__PURE__ */ Error(`${e} ${i.url}
Playlist starting @${t.startSN}
${t.m3u8}

Playlist starting @${n.startSN}
${n.m3u8}`);
}
function im(e, t, n = !0, r) {
	let i = t.startSN + t.skippedSegments - e.startSN, a = e.fragments, o = i >= 0, s = 0;
	if (o && i < a.length) s = a[i].start, r?.log(`Aligning playlists based on SN ${t.startSN} (diff: ${s})`);
	else if (o && t.startSN === e.endSN + 1) s = e.fragmentEnd, r?.log(`Aligning playlists based on first/last SN ${t.startSN} (diff: ${s})`);
	else if (o && n) s = e.fragmentStart + i * t.levelTargetDuration;
	else if (!t.skippedSegments && t.fragmentStart === 0) s = e.fragmentStart, r?.log(`Aligning playlists based on first SN ${t.startSN} (diff: ${s})`);
	else return s;
	return am(t, s), s;
}
function am(e, t) {
	if (t) {
		let n = e.fragments;
		for (let r = e.skippedSegments; r < n.length; r++) n[r].addStart(t);
		e.fragmentHint && e.fragmentHint.addStart(t);
	}
}
function om(e, t = 1e400) {
	let n = 1e3 * e.targetduration;
	if (e.updated) {
		let r = e.fragments;
		if (r.length && n * 4 > t) {
			let e = r[r.length - 1].duration * 1e3;
			e > 0 && e < n && (n = e);
		}
	} else n /= 2;
	return Math.round(n);
}
function sm(e, t, n) {
	if (!e) return null;
	let r = e.fragments[t - e.startSN];
	return r || (r = e.fragmentHint)?.sn === t ? r : n && t < e.startSN && n.sn === t ? n : null;
}
function cm(e, t, n) {
	return e ? lm(e.partList, t, n) : null;
}
function lm(e, t, n) {
	if (e) for (let r = e.length; r--;) {
		let i = e[r];
		if (i.index === n && i.fragment.sn === t) return i;
	}
	return null;
}
function um(e) {
	e.forEach((e, t) => {
		var n;
		(n = e.details) == null || n.fragments.forEach((e) => {
			e.level = t, e.initSegment && (e.initSegment.level = t);
		});
	});
}
function dm(e, t) {
	return e !== t && t ? fm(e) !== fm(t) : !1;
}
function fm(e) {
	return e.replace(/\?[^?]*$/, "");
}
var pm = class extends ei {
	constructor(e, t) {
		super(t, e.logger), this.hls = void 0, this.canLoad = !1, this.timer = -1, this.loadingSync = !1, this.hls = e;
	}
	destroy() {
		this.clearTimer(), this.hls = null;
	}
	clearTimer() {
		this.timer !== -1 && (self.clearTimeout(this.timer), this.timer = -1);
	}
	startLoad() {
		this.canLoad = !0, this.loadPlaylist();
	}
	stopLoad() {
		this.canLoad = !1, this.clearTimer();
	}
	switchParams(e, t, n) {
		let r = t?.renditionReports;
		if (r) {
			let i = -1;
			for (let n = 0; n < r.length; n++) {
				let a = r[n], o;
				try {
					o = new self.URL(a.URI, t.url).href;
				} catch (e) {
					this.warn(`Could not construct new URL for Rendition Report: ${e}`), o = a.URI || "";
				}
				if (o === e) {
					i = n;
					break;
				}
				o === e.substring(0, o.length) && (i = n);
			}
			if (i !== -1) {
				let e = r[i], a = parseInt(e["LAST-MSN"]) || t.lastPartSn, o = parseInt(e["LAST-PART"]) || t.lastPartIndex;
				if (this.hls.config.lowLatencyMode) {
					let e = Math.min(t.age - t.partTarget, t.targetduration);
					o >= 0 && e > t.partTarget && (o += 1);
				}
				let s = n && iu(n);
				return new au(a, o >= 0 ? o : void 0, s);
			}
		}
	}
	loadPlaylist(e) {
		this.clearTimer();
	}
	loadingPlaylist(e, t) {
		this.clearTimer();
	}
	shouldLoadPlaylist(e) {
		return this.canLoad && !!e && !!e.url && (!e.details || e.details.live);
	}
	getUrlWithDirectives(e, t) {
		if (t) try {
			return t.addDirectives(e);
		} catch (e) {
			this.warn(`Could not construct new URL with HLS Delivery Directives: ${e}`);
		}
		return e;
	}
	playlistLoaded(e, t, n) {
		let { details: r, stats: i } = t, a = r.fragments, o = self.performance.now(), s = i.loading.first ? Math.max(0, Math.floor(o - i.loading.first)) : 0;
		r.advancedDateTime = Date.now() - s;
		let c = this.hls.config.timelineOffset;
		if (c !== r.appliedTimelineOffset) {
			let e = Math.max(c || 0, 0);
			r.appliedTimelineOffset = e, a.forEach((t) => {
				t?.setStart(t.playlistOffset + e);
			});
		}
		if (r.live || n != null && n.live) {
			let c = "levelInfo" in t ? t.levelInfo : t.track;
			r.reloaded(n);
			let l = a[a.length - 1]?.type;
			if (r.misses >= this.hls.config.liveMaxUnchangedPlaylistRefresh) {
				let e = /* @__PURE__ */ Error(`${l} playlist ${c.id} hit max allowed unchanged reloads.`);
				this.warn(e);
				let { networkDetails: n, context: a } = t;
				this.hls.trigger(V.ERROR, {
					type: z.NETWORK_ERROR,
					details: B.PLAYLIST_UNCHANGED_ERROR,
					fatal: !1,
					url: r.url,
					error: e,
					reason: e.message,
					level: t.level,
					parent: l,
					context: a,
					networkDetails: n,
					stats: i
				});
				return;
			}
			if (n) {
				_p(n, r, this);
				let e = r.playlistParsingError;
				if (e) {
					this.warn(e);
					let n = this.hls;
					if (!n.config.ignorePlaylistParsingErrors) {
						let { networkDetails: a } = t;
						n.trigger(V.ERROR, {
							type: z.NETWORK_ERROR,
							details: B.LEVEL_PARSING_ERROR,
							fatal: !1,
							url: r.url,
							error: e,
							reason: e.message,
							level: t.level,
							parent: l,
							networkDetails: a,
							stats: i
						});
						return;
					}
					r.playlistParsingError = null;
				}
			}
			r.requestScheduled === -1 && (r.requestScheduled = i.loading.start);
			let u = this.hls.mainForwardBufferInfo, d = u ? u.end - u.len : 0, f = om(r, (r.edge - d) * 1e3);
			r.requestScheduled + f < o ? r.requestScheduled = o : r.requestScheduled <= o && (r.requestScheduled += f);
			let p = t.deliveryDirectives, m, h, g;
			if (this.log(`live playlist ${e} ${r.advanced ? `REFRESHED ${r.lastPartSn} - ${r.lastPartIndex}` : r.updated ? "UPDATED" : `MISSED (received ${r.lastPartSn} - ${r.lastPartIndex}${p ? ` | requested ${p.msn} - ${p.part}` : ""})`}`), !this.canLoad || !r.live) return;
			if (r.canBlockReload && r.advanced) {
				let e = this.hls.config.lowLatencyMode, i = r.lastPartSn, a = r.endSN, s = r.lastPartIndex, l = s !== -1, u = i === a;
				l ? u ? (h = a + 1, g = e ? 0 : s) : (h = i, g = e ? s + 1 : r.maxPartIndex) : h = a + 1;
				let d = r.age, f = d + r.ageHeader, p = Math.min(f - r.partTarget, r.targetduration * 1.5);
				if (p > 0) {
					if (f > r.targetduration * 3) this.log(`Playlist last advanced ${d.toFixed(2)}s ago. Omitting segment and part directives.`), h = void 0, g = void 0;
					else if (n != null && n.tuneInGoal && f - r.partTarget > n.tuneInGoal) this.warn(`CDN Tune-in goal increased from: ${n.tuneInGoal} to: ${p} with playlist age: ${r.age}`), p = 0;
					else {
						let e = Math.floor(p / r.targetduration);
						if (h += e, g !== void 0) {
							let e = Math.round(p % r.targetduration / r.partTarget);
							g += e;
						}
						this.log(`CDN Tune-in age: ${r.ageHeader}s last advanced ${d.toFixed(2)}s goal: ${p} skip sn ${e} to part ${g}`);
					}
					r.tuneInGoal = p;
				}
				if (m = this.getDeliveryDirectives(r, t.deliveryDirectives, h, g), e || !u) {
					r.requestScheduled = o, this.loadingPlaylist(c, m);
					return;
				}
			} else (r.canBlockReload || r.canSkipUntil) && (m = this.getDeliveryDirectives(r, t.deliveryDirectives, h, g));
			m && h !== void 0 && r.canBlockReload && (r.requestScheduled = i.loading.first + Math.max(f - s * 2, f / 2)), this.scheduleLoading(c, m, r);
		} else this.clearTimer();
	}
	scheduleLoading(e, t, n) {
		let r = n || e.details;
		if (!r) {
			this.loadingPlaylist(e, t);
			return;
		}
		let i = self.performance.now(), a = r.requestScheduled;
		if (i >= a && !this.loadingSync) {
			this.loadingSync = !0, this.loadingPlaylist(e, t), this.loadingSync = !1;
			return;
		}
		let o = Math.max(a - i, 0);
		this.log(`reload live playlist ${e.name || e.bitrate + "bps"} in ${Math.round(o)} ms`), this.clearTimer(), this.timer = self.setTimeout(() => this.loadingPlaylist(e, t), o);
	}
	getDeliveryDirectives(e, t, n, r) {
		let i = iu(e);
		return t != null && t.skip && e.deltaUpdateFailed && (n = t.msn, r = t.part, i = ru.No), new au(n, r, i);
	}
	checkRetry(e) {
		let t = e.details, n = sr(e), r = e.errorAction, { action: i, retryCount: a = 0, retryConfig: o } = r || {}, s = !!r && !!o && (i === cd.RetryRequest || !r.resolved && i === cd.SendAlternateToPenaltyBox);
		if (s) {
			var c;
			if (a >= o.maxNumRetry) return !1;
			if (n && (c = e.context) != null && c.deliveryDirectives) this.warn(`Retrying playlist loading ${a + 1}/${o.maxNumRetry} after "${t}" without delivery-directives`), this.loadPlaylist();
			else {
				let n = mr(e.response?.code);
				if (this.clearTimer(), n) this.log("Waiting for connection (offline)"), e.reason = "offline", this.timer = self.setTimeout(() => this.checkOfflineStatus(), 1e3);
				else {
					let e = dr(o, a);
					this.warn(`Retrying playlist loading ${a + 1}/${o.maxNumRetry} after "${t}" in ${e}ms`), this.timer = self.setTimeout(() => this.loadPlaylist(), e);
				}
			}
			e.levelRetry = !0, r.resolved = !0;
		}
		return s;
	}
	checkOfflineStatus() {
		this.clearTimer(), mr(0) ? this.timer = self.setTimeout(() => this.checkOfflineStatus(), 1e3) : (this.log("Connection restored (online)"), this.loadPlaylist());
	}
}, mm = class {
	constructor(e) {
		this.tracks = void 0, this.queues = {
			video: [],
			audio: [],
			audiovideo: []
		}, this.tracks = e;
	}
	destroy() {
		this.tracks = this.queues = null;
	}
	append(e, t, n) {
		if (this.queues === null || this.tracks === null) return;
		let r = this.queues[t];
		r.push(e), r.length === 1 && !n && this.executeNext(t);
	}
	appendBlocker(e) {
		return new Promise((t) => {
			let n = {
				label: "async-blocker",
				execute: t,
				onStart: () => {},
				onComplete: () => {},
				onError: () => {}
			};
			this.append(n, e);
		});
	}
	prependBlocker(e) {
		return new Promise((t) => {
			if (this.queues) {
				let n = {
					label: "async-blocker-prepend",
					execute: t,
					onStart: () => {},
					onComplete: () => {},
					onError: () => {}
				};
				this.queues[e].unshift(n);
			}
		});
	}
	removeBlockers() {
		this.queues !== null && [
			this.queues.video,
			this.queues.audio,
			this.queues.audiovideo
		].forEach((e) => {
			let t = e[0]?.label;
			t === "async-blocker" || t === "async-blocker-prepend" ? (e[0].execute(), e.splice(0, 1)) : t === "block-audio" && e.splice(0, 1);
		});
	}
	insertNext(e, t) {
		this.queues !== null && this.queues[t].splice(1, 0, ...e);
	}
	unblockAudio() {
		this.queues !== null && this.current("audio")?.label === "block-audio" && this.shiftAndExecuteNext("audio");
	}
	audioBlocking() {
		return this.queues !== null && this.queues.audio.some((e) => e.label === "block-audio");
	}
	executeNext(e) {
		if (this.queues === null || this.tracks === null) return;
		let t = this.queues[e];
		if (t.length) {
			let n = t[0];
			try {
				n.execute();
			} catch (t) {
				if (n.onError(t), this.queues === null || this.tracks === null) return;
				let r = this.tracks[e]?.buffer;
				r != null && r.updating || this.shiftAndExecuteNext(e);
			}
		}
	}
	shiftAndExecuteNext(e) {
		this.queues !== null && (this.queues[e].shift(), this.executeNext(e));
	}
	current(e) {
		return this.queues?.[e][0] || null;
	}
	toString() {
		let { queues: e, tracks: t } = this;
		return e === null || t === null ? "<destroyed>" : `
${this.list("video")}
${this.list("audio")}
${this.list("audiovideo")}}`;
	}
	list(e) {
		var t, n;
		return (t = this.queues) != null && t[e] || (n = this.tracks) != null && n[e] ? `${e}: (${this.listSbInfo(e)}) ${this.listOps(e)}` : "";
	}
	listSbInfo(e) {
		let t = this.tracks?.[e], n = t?.buffer;
		return n ? `SourceBuffer${n.updating ? " updating" : ""}${t.ended ? " ended" : ""}${t.ending ? " ending" : ""}` : "none";
	}
	listOps(e) {
		return this.queues?.[e].map((e) => e.label).join(", ") || "";
	}
}, hm = {
	length: 0,
	start: () => 0,
	end: () => 0
}, Z = class e {
	static isBuffered(t, n) {
		if (t) {
			let r = e.getBuffered(t);
			for (let e = r.length; e--;) if (n >= r.start(e) && n <= r.end(e)) return !0;
		}
		return !1;
	}
	static bufferedRanges(t) {
		if (t) {
			let n = e.getBuffered(t);
			return e.timeRangesToArray(n);
		}
		return [];
	}
	static timeRangesToArray(e) {
		let t = [];
		for (let n = 0; n < e.length; n++) t.push({
			start: e.start(n),
			end: e.end(n)
		});
		return t;
	}
	static bufferInfo(t, n, r) {
		if (t) {
			let i = e.bufferedRanges(t);
			if (i.length) return e.bufferedInfo(i, n, r);
		}
		return {
			len: 0,
			start: n,
			end: n,
			bufferedIndex: -1
		};
	}
	static bufferedInfo(e, t, n) {
		t = Math.max(0, t), e.length > 1 && e.sort((e, t) => e.start - t.start || t.end - e.end);
		let r = -1, i = [];
		if (n) for (let a = 0; a < e.length; a++) {
			t >= e[a].start && t <= e[a].end && (r = a);
			let o = i.length;
			if (o) {
				let t = i[o - 1].end;
				e[a].start - t < n ? e[a].end > t && (i[o - 1].end = e[a].end) : i.push(e[a]);
			} else i.push(e[a]);
		}
		else i = e;
		let a = 0, o, s = t, c = t;
		for (let e = 0; e < i.length; e++) {
			let l = i[e].start, u = i[e].end;
			if (r === -1 && t >= l && t <= u && (r = e), t + n >= l && t < u) s = l, c = u, a = c - t;
			else if (t + n < l) {
				o = l;
				break;
			}
		}
		return {
			len: a,
			start: s || 0,
			end: c || 0,
			nextStart: o,
			buffered: e,
			bufferedIndex: r
		};
	}
	static getBuffered(e) {
		try {
			return e.buffered || hm;
		} catch (e) {
			return K.log("failed to get media.buffered", e), hm;
		}
	}
};
function gm(e, t, n) {
	Q(e, t, n), e.addEventListener(t, n);
}
function Q(e, t, n) {
	e.removeEventListener(t, n);
}
function _m(e) {
	let t = "", n = e.length;
	for (let r = 0; r < n; r++) t += `[${e.start(r).toFixed(3)}-${e.end(r).toFixed(3)}]`;
	return t;
}
var eh = /(avc[1234]|hvc1|hev1|dvh[1e]|vp09|av01)(?:\.[^.,]+)+/, th = "HlsJsTrackRemovedError", nh = "HlsJsSourceBufferError", rh = .25, ih = .001, ah = class extends Error {
	constructor(e) {
		super(e), this.name = th;
	}
}, oh = class extends ei {
	constructor(e, t) {
		super("buffer-controller", e.logger), this.hls = void 0, this.fragmentTracker = void 0, this.fragmentAppendProgress = Object.create(null), this.appendsWithoutProgress = Object.create(null), this.details = null, this._objectUrl = null, this.operationQueue = null, this.bufferCodecEventsTotal = 0, this.media = null, this.mediaSource = null, this.lastMpegAudioChunk = null, this.lastVideoAppendEnd = 0, this.appendSource = void 0, this.transferData = void 0, this.overrides = void 0, this.appendErrors = {
			audio: 0,
			video: 0,
			audiovideo: 0
		}, this.appendError = void 0, this._quotaEvictionPending = {}, this.tracks = {}, this.sourceBuffers = [[null, null], [null, null]], this._onEndStreaming = (e) => {
			this.hls && this.mediaSource?.readyState === "open" && this.media && !this.media.seeking && this.hls.pauseBuffering();
		}, this._onStartStreaming = (e) => {
			this.hls && this.hls.resumeBuffering();
		}, this.updateDurationSync = () => {
			let e = this.getDurationAndRange();
			e && this.updateMediaSource(e);
		}, this._onMediaSourceOpen = (e) => {
			let { media: t, mediaSource: n } = this;
			e && this.log("Media source opened"), t && n && (Q(n, "sourceopen", this._onMediaSourceOpen), Q(t, "emptied", this._onMediaEmptied), this.updateDuration(), this.hls.trigger(V.MEDIA_ATTACHED, {
				media: t,
				mediaSource: n
			}), this.mediaSource !== null && this.checkPendingTracks());
		}, this._onMediaSourceClose = () => {
			if (this.log("Media source closed"), this.media) {
				if (this.isMediaSourceReplaced()) {
					let { currentSrc: e } = this.media, t = e && e !== this._objectUrl ? e : this.mediaSrc;
					this.warn(`MediaSource closed after media element switched to another source (${this._objectUrl} > ${t}) - detaching media`), this.hls.detachMedia();
					return;
				}
				let e = this.media.error, { appendError: t, appendErrors: n } = this, r = !1;
				!t && e && (r = Math.max(++n.audio, ++n.video, ++n.audiovideo) >= this.hls.config.appendErrorMaxRetry);
				let i = /* @__PURE__ */ Error(`MediaSource closed while media attached${uh(r, e)}`);
				this.warn(i), this.hls.trigger(V.ERROR, G({ fatal: r }, t, {
					type: z.MEDIA_ERROR,
					details: B.MEDIA_SOURCE_REQUIRES_RESET,
					error: i
				}));
			}
		}, this._onMediaSourceEnded = () => {
			this.log("Media source ended");
		}, this._onMediaEmptied = () => {
			let { mediaSrc: e, _objectUrl: t } = this;
			e !== t && this.error(`Media element src was set while attaching MediaSource (${t} > ${e})`);
		}, this._onMediaError = () => {
			let { media: e } = this;
			e && this.log(`Media error (code: ${e.error?.code}): ${e.error?.message}`);
		}, this.hls = e, this.fragmentTracker = t, this.appendSource = fi(di(e.config.preferManagedMediaSource)), this.initTracks(), this.registerListeners();
	}
	hasSourceTypes() {
		return Object.keys(this.tracks).length > 0;
	}
	destroy() {
		this.unregisterListeners(), this.details = null, this.lastMpegAudioChunk = null, this.transferData = this.overrides = void 0, this.operationQueue &&= (this.operationQueue.destroy(), null), this.hls = this.fragmentTracker = null, this._onMediaSourceOpen = this._onMediaSourceClose = null, this._onMediaSourceEnded = null, this._onStartStreaming = this._onEndStreaming = null, this._onMediaEmptied = this._onMediaError = null, this.updateDurationSync = null;
	}
	registerListeners() {
		let { hls: e } = this;
		e.on(V.MEDIA_ATTACHING, this.onMediaAttaching, this), e.on(V.MEDIA_DETACHING, this.onMediaDetaching, this), e.on(V.MANIFEST_LOADING, this.onManifestLoading, this), e.on(V.MANIFEST_PARSED, this.onManifestParsed, this), e.on(V.BUFFER_RESET, this.onBufferReset, this), e.on(V.BUFFER_APPENDING, this.onBufferAppending, this), e.on(V.BUFFER_CODECS, this.onBufferCodecs, this), e.on(V.BUFFER_EOS, this.onBufferEos, this), e.on(V.BUFFER_FLUSHING, this.onBufferFlushing, this), e.on(V.LEVEL_UPDATED, this.onLevelUpdated, this), e.on(V.FRAG_PARSED, this.onFragParsed, this), e.on(V.FRAG_CHANGED, this.onFragChanged, this), e.on(V.ERROR, this.onError, this);
	}
	unregisterListeners() {
		let { hls: e } = this;
		e.off(V.MEDIA_ATTACHING, this.onMediaAttaching, this), e.off(V.MEDIA_DETACHING, this.onMediaDetaching, this), e.off(V.MANIFEST_LOADING, this.onManifestLoading, this), e.off(V.MANIFEST_PARSED, this.onManifestParsed, this), e.off(V.BUFFER_RESET, this.onBufferReset, this), e.off(V.BUFFER_APPENDING, this.onBufferAppending, this), e.off(V.BUFFER_CODECS, this.onBufferCodecs, this), e.off(V.BUFFER_EOS, this.onBufferEos, this), e.off(V.BUFFER_FLUSHING, this.onBufferFlushing, this), e.off(V.LEVEL_UPDATED, this.onLevelUpdated, this), e.off(V.FRAG_PARSED, this.onFragParsed, this), e.off(V.FRAG_CHANGED, this.onFragChanged, this), e.off(V.ERROR, this.onError, this);
	}
	transferMedia() {
		let { media: e, mediaSource: t } = this;
		if (!e) return null;
		let n = {};
		if (this.operationQueue) {
			let e = this.isUpdating();
			e || this.operationQueue.removeBlockers();
			let t = this.isQueued();
			(e || t) && this.warn(`Transfering MediaSource with${t ? " operations in queue" : ""}${e ? " updating SourceBuffer(s)" : ""} ${this.operationQueue}`), this.operationQueue.destroy();
		}
		let r = this.transferData;
		return r && !this.sourceBufferCount && r.mediaSource === t ? G(n, r.tracks) : this.sourceBuffers.forEach((e) => {
			let [t] = e;
			t && (n[t] = G({}, this.tracks[t]), this.removeBuffer(t)), e[0] = e[1] = null;
		}), {
			media: e,
			mediaSource: t,
			tracks: n
		};
	}
	initTracks() {
		let e = {};
		this.resetAppendProgress(), this.sourceBuffers = [[null, null], [null, null]], this.tracks = e, this.resetQueue(), this.lastMpegAudioChunk = null, this.lastVideoAppendEnd = 0;
	}
	onManifestLoading() {
		this.bufferCodecEventsTotal = 0, this.details = null, this.resetAppendErrors(), this.resetAppendProgress();
	}
	onManifestParsed(e, t) {
		var n;
		let r = 2;
		(t.audio && !t.video || !t.altAudio) && (r = 1), this.bufferCodecEventsTotal = r, this.log(`${r} bufferCodec event(s) expected.`), (n = this.transferData) != null && n.mediaSource && this.sourceBufferCount && r && this.bufferCreated();
	}
	onMediaAttaching(e, t) {
		let n = this.media = t.media;
		this.transferData = this.overrides = void 0;
		let r = di(this.appendSource);
		if (r) {
			let e = !!t.mediaSource;
			(e || t.overrides) && (this.transferData = t, this.overrides = t.overrides);
			let i = this.mediaSource = t.mediaSource || new r();
			if (this.assignMediaSource(i), e) this._objectUrl = n.src, this.attachTransferred();
			else {
				let e = this._objectUrl = self.URL.createObjectURL(i), t = this.hls.config, r = t.emeEnabled && n.mediaKeys ? t.emeController?.CDMCleanupPromise : null;
				r ? r.then(() => {
					this.hls && this.setSource(n, i, e);
				}).catch(() => {}) : this.setSource(n, i, e);
			}
			gm(n, "emptied", this._onMediaEmptied), gm(n, "error", this._onMediaError), this.appendSource && gm(n, "seeking", this._onStartStreaming);
		}
	}
	setSource(e, t, n) {
		if (this.appendSource) try {
			e.removeAttribute("src");
			let r = self.ManagedMediaSource;
			e.disableRemotePlayback = e.disableRemotePlayback || r && t instanceof r, sh(e), ch(e, n), e.load();
		} catch {
			e.src = n;
		}
		else e.src = n;
	}
	assignMediaSource(e) {
		this.log(`${this.transferData?.mediaSource === e ? "transferred" : "created"} media source: ${e.constructor?.name}`), gm(e, "sourceopen", this._onMediaSourceOpen), gm(e, "sourceended", this._onMediaSourceEnded), gm(e, "sourceclose", this._onMediaSourceClose), this.appendSource && (gm(e, "startstreaming", this._onStartStreaming), gm(e, "endstreaming", this._onEndStreaming));
	}
	attachTransferred() {
		let e = this.media, t = this.transferData;
		if (!t || !e) return;
		let n = this.tracks, r = t.tracks, i = r ? Object.keys(r) : null, a = i ? i.length : 0, o = () => {
			Promise.resolve().then(() => {
				this.media && this.mediaSourceOpenOrEnded && this._onMediaSourceOpen();
			});
		};
		if (r && i && a) {
			if (!this.tracksReady) {
				this.hls.config.startFragPrefetch = !0, this.log("attachTransferred: waiting for SourceBuffer track info");
				return;
			}
			if (this.log(`attachTransferred: (bufferCodecEventsTotal ${this.bufferCodecEventsTotal})
required tracks: ${du(n, (e, t) => e === "initSegment" ? void 0 : t)};
transfer tracks: ${du(r, (e, t) => e === "initSegment" ? void 0 : t)}}`), !pi(r, n)) {
				t.mediaSource = null, t.tracks = void 0;
				let i = e.currentTime, a = this.details, o = Math.max(i, a?.fragments[0].start || 0);
				if (o - i > 1) {
					this.log(`attachTransferred: waiting for playback to reach new tracks start time ${i} -> ${o}`);
					return;
				}
				this.warn(`attachTransferred: resetting MediaSource for incompatible tracks ("${Object.keys(r)}"->"${Object.keys(n)}") start time: ${o} currentTime: ${i}`), this.onMediaDetaching(V.MEDIA_DETACHING, {}), this.onMediaAttaching(V.MEDIA_ATTACHING, t), e.currentTime = o;
				return;
			}
			this.transferData = void 0, i.forEach((e) => {
				let t = e, n = r[t];
				if (n) {
					let e = n.buffer;
					if (e) {
						let r = this.fragmentTracker, i = n.id;
						if (r.hasFragments(i) || r.hasParts(i)) {
							let n = Z.getBuffered(e);
							r.detectEvictedFragments(t, n, i, null, null, !0);
						}
						let a = lh(t), o = [t, e];
						this.sourceBuffers[a] = o, e.updating && this.operationQueue && this.operationQueue.prependBlocker(t), this.trackSourceBuffer(t, n);
					}
				}
			}), o(), this.bufferCreated();
		} else this.log("attachTransferred: MediaSource w/o SourceBuffers"), o();
	}
	get mediaSourceOpenOrEnded() {
		let e = this.mediaSource?.readyState;
		return e === "open" || e === "ended";
	}
	onMediaDetaching(e, t) {
		let n = !!t.transferMedia;
		this.transferData = this.overrides = void 0;
		let { media: r, mediaSource: i, _objectUrl: a } = this;
		if (i) {
			if (this.log(`media source ${n ? "transferring" : "detaching"}`), n) this.sourceBuffers.forEach(([e]) => {
				e && this.removeBuffer(e);
			}), this.resetQueue();
			else {
				if (this.mediaSourceOpenOrEnded) {
					let e = i.readyState === "open";
					try {
						let t = i.sourceBuffers;
						for (let n = t.length; n--;) e && t[n].abort(), i.removeSourceBuffer(t[n]);
						e && i.endOfStream();
					} catch (e) {
						this.warn(`onMediaDetaching: ${e.message} while calling endOfStream`);
					}
				}
				this.sourceBufferCount && this.onBufferReset();
			}
			Q(i, "sourceopen", this._onMediaSourceOpen), Q(i, "sourceended", this._onMediaSourceEnded), Q(i, "sourceclose", this._onMediaSourceClose), this.appendSource && (Q(i, "startstreaming", this._onStartStreaming), Q(i, "endstreaming", this._onEndStreaming)), this.mediaSource = null, this._objectUrl = null;
		}
		r && (Q(r, "emptied", this._onMediaEmptied), Q(r, "error", this._onMediaError), Q(r, "seeking", this._onStartStreaming), n || (a && self.URL.revokeObjectURL(a), this.mediaSrc === a && !this.isMediaSourceReplaced(a) ? (r.removeAttribute("src"), this.appendSource && sh(r), r.load()) : this.warn("media|source.src was changed by a third party - skip cleanup")), this.media = null);
	}
	onBufferReset() {
		this.sourceBuffers.forEach(([e]) => {
			e && this.resetBuffer(e);
		}), this.initTracks();
	}
	resetBuffer(e) {
		let t = this.tracks[e]?.buffer;
		if (this.removeBuffer(e), t) try {
			var n;
			(n = this.mediaSource) != null && n.sourceBuffers.length && this.mediaSource.removeSourceBuffer(t);
		} catch (t) {
			this.warn(`onBufferReset ${e}`, t);
		}
		delete this.tracks[e];
	}
	removeBuffer(e) {
		this.removeBufferListeners(e), this.sourceBuffers[lh(e)] = [null, null];
		let t = this.tracks[e];
		t && (this.clearBufferAppendTimeoutId(t), t.buffer = void 0);
	}
	resetQueue() {
		this.operationQueue && this.operationQueue.destroy(), this.operationQueue = new mm(this.tracks);
	}
	onBufferCodecs(e, t) {
		let n = this.tracks, r = Object.keys(t);
		this.log(`BUFFER_CODECS: "${r}" (current SB count ${this.sourceBufferCount})`);
		let i = "audiovideo" in t && (n.audio || n.video) || n.audiovideo && ("audio" in t || "video" in t), a = !i && this.sourceBufferCount && this.media && r.some((e) => !n[e]);
		i || a ? this.warn(`Unsupported transition between "${Object.keys(n)}" and "${r}" SourceBuffers`) : (r.forEach((e) => {
			var r;
			let { id: i, codec: a, levelCodec: o, container: s, metadata: c, supplemental: l } = t[e], u = n[e], d = (r = this.transferData) == null || (r = r.tracks) == null ? void 0 : r[e], f = d != null && d.buffer ? d : u, p = f?.pendingCodec || f?.codec, m = f?.levelCodec;
			u ||= n[e] = {
				buffer: void 0,
				listeners: [],
				codec: a,
				supplemental: l,
				container: s,
				levelCodec: o,
				metadata: c,
				id: i
			};
			let h = dl(p, m), g = h?.replace(eh, "$1"), _ = dl(a, o), v = _?.replace(eh, "$1");
			_ && h && g !== v && (e.slice(0, 5) === "audio" && (_ = ll(_, this.appendSource)), this.log(`switching codec ${p} to ${_}`), _ !== (u.pendingCodec || u.codec) && (u.pendingCodec = _), u.container = s, this.appendChangeType(e, s, _));
		}), (this.tracksReady || this.sourceBufferCount) && (t.tracks = this.sourceBufferTracks), this.sourceBufferCount || (this.bufferCodecEventsTotal > 1 && !this.tracks.video && !t.video && t.audio?.id === "main" && (this.log("Main audio-only"), this.bufferCodecEventsTotal = 1), this.mediaSourceOpenOrEnded && this.checkPendingTracks()));
	}
	get sourceBufferTracks() {
		return Object.keys(this.tracks).reduce((e, t) => {
			let n = this.tracks[t];
			return e[t] = {
				id: n.id,
				container: n.container,
				codec: n.codec,
				levelCodec: n.levelCodec
			}, e;
		}, {});
	}
	appendChangeType(e, t, n) {
		let r = `${t};codecs=${n}`, i = {
			label: `change-type=${r}`,
			execute: () => {
				let i = this.tracks[e];
				if (i) {
					let a = i.buffer;
					a != null && a.changeType && (this.log(`changing ${e} sourceBuffer type to ${r}`), a.changeType(r), i.codec = n, i.container = t);
				}
				this.shiftAndExecuteNext(e);
			},
			onStart: () => {},
			onComplete: () => {},
			onError: (t) => {
				this.warn(`Failed to change ${e} SourceBuffer type`, t);
			}
		};
		this.append(i, e, this.isPending(this.tracks[e]));
	}
	blockAudio(e) {
		let t = e.start, n = t + e.duration * .05;
		this.fragmentTracker.getAppendedFrag(t, U.MAIN)?.gap !== !0 && this.append({
			label: "block-audio",
			execute: () => {
				(this.lastVideoAppendEnd > n || Z.isBuffered(this.tracks.video?.buffer, n) || this.fragmentTracker.getAppendedFrag(n, U.MAIN)?.gap === !0) && this.unblockAudio();
			},
			onStart: () => {},
			onComplete: () => {},
			onError: (e) => {
				this.warn("Error executing block-audio operation", e);
			}
		}, "audio", !0);
	}
	unblockAudio() {
		this.operationQueue && this.operationQueue.unblockAudio();
	}
	onBufferAppending(e, t) {
		let { tracks: n } = this, { data: r, type: i, parent: a, frag: o, part: s, chunkMeta: c, offset: l } = t, u = c.buffering[i], d = mn(o) && !s && !o.gap && !c.partial && !c.iframe, f = null, p = !1, { sn: m, cc: h } = o, g = self.performance.now();
		u.start = g;
		let _ = o.stats.buffering, v = s ? s.stats.buffering : null;
		_.start === 0 && (_.start = g), v?.start === 0 && (v.start = g);
		let y = n.audio, b = !1;
		i === "audio" && y?.container === "audio/mpeg" && (b = !this.lastMpegAudioChunk || c.id === 1 || this.lastMpegAudioChunk.sn !== c.sn, this.lastMpegAudioChunk = c);
		let x = n.video, S = x?.buffer;
		if (S && m !== "initSegment" && l !== void 0) {
			let e = y?.buffer, t = s || o;
			if (i === "audio" && a !== "main" && !(x.ending || x.ended) && e && Z.getBuffered(e).length) {
				let e = t.start + t.duration * .05, n = Z.getBuffered(S), r = this.currentOp("video");
				(!n.length && !r || !Z.isBuffered(S, e) && this.lastVideoAppendEnd < e) && this.blockAudio(t);
			} else if (i === "video") {
				let e = t.end, n = this.lastVideoAppendEnd - e;
				this.lastVideoAppendEnd = e, n < 0 || n > t.duration ? this.unblockAudio() : this.isAudioBlocked() && this.executeNext("audio");
			}
		}
		let C = (s || o).start, w = {
			label: `append-${i}`,
			execute: () => {
				u.executeStart = self.performance.now();
				let e = this.tracks[i]?.buffer;
				e && (d && (f = Z.timeRangesToArray(Z.getBuffered(e)), p = ph(fh(f, o), o)), b ? this.updateTimestampOffset(e, C, .1, i, m, h) : l !== void 0 && R(l) && this.updateTimestampOffset(e, l, 1e-6, i, m, h)), this.appendExecutor(r, i);
			},
			onStart: () => {},
			onComplete: () => {
				this.clearBufferAppendTimeoutId(this.tracks[i]);
				let e = self.performance.now();
				u.executeEnd = u.end = e, _.first === 0 && (_.first = e), v?.first === 0 && (v.first = e);
				let t = {};
				if (this.sourceBuffers.forEach(([e, n]) => {
					e && (t[e] = Z.getBuffered(n));
				}), d) {
					let e = this.getFragmentAppendProgress(o), n = t[i];
					if (n && f) {
						let t = fh(Z.timeRangesToArray(n), o);
						e.progressed ||= t - fh(f, o) > ih;
						let r = p && ph(t, o);
						e.fullyBuffered[i] = (e.fullyBuffered[i] === void 0 || e.fullyBuffered[i]) && r;
					}
				}
				this.hls.trigger(V.BUFFER_APPENDED, {
					type: i,
					frag: o,
					part: s,
					chunkMeta: c,
					parent: a,
					timeRanges: t
				});
			},
			onError: (e) => {
				this.clearBufferAppendTimeoutId(this.tracks[i]);
				let t = e.code === DOMException.QUOTA_EXCEEDED_ERR || e.name == "QuotaExceededError" || "quota" in e;
				if (t && !this._quotaEvictionPending[i]) {
					let e = this.getBackBufferEvictionTarget(i, r.byteLength, o.type);
					if (e > 0) {
						this._quotaEvictionPending[i] = !0, this.log(`QuotaExceededError on "${i}" append sn: ${m} - evicting back buffer to ${e.toFixed(3)}s and retrying`);
						let t = this.getFlushOp(i, 0, e), n = this.getClearEvictionPendingOp(i);
						this.insertNext([
							t,
							w,
							n
						], i);
						return;
					}
					this.warn(`QuotaExceededError on "${i}" sn: ${m} - no back buffer available to evict`);
				}
				d && (this.getFragmentAppendProgress(o).errored = !0);
				let n = {
					type: z.MEDIA_ERROR,
					parent: a,
					details: B.BUFFER_APPEND_ERROR,
					sourceBufferName: i,
					frag: o,
					part: s,
					chunkMeta: c,
					error: e,
					err: e,
					fatal: !1
				}, l = this.media?.error;
				if (e.name === th && this.sourceBufferCount === 0 && (!this.media || this.pendingTrackCount === 0)) n.errorAction = pd(!0);
				else {
					t && (n.details = B.BUFFER_FULL_ERROR);
					let r = ++this.appendErrors[i], a = this.hls.config.appendErrorMaxRetry;
					this.warn(`Failed ${r}/${a + 1} times to append segment in "${i}" sourceBuffer with error: ${e.message}`), r >= a && (n.fatal = !t);
					let o = this.mediaSource?.readyState;
					(o === "ended" || o === "closed" || l) && !this.isMediaSourceReplaced() && (this.warn(`MediaSource readyState "${o}" during SourceBuffer${uh(n.fatal, l)}`), n.details = B.MEDIA_SOURCE_REQUIRES_RESET);
				}
				this.appendError = n, this.hls.trigger(V.ERROR, n), t && this.hls && this.trimBuffers(o.start, 1);
			}
		};
		this.log(`queuing "${i}" append sn: ${m}${s ? " p: " + s.index : ""} of ${a} playlist ${o.level} cc: ${h} offset: ${l} bytes: ${r.byteLength}`), this.append(w, i, this.isPending(this.tracks[i]));
	}
	getClearEvictionPendingOp(e) {
		return {
			label: "clear",
			execute: () => {
				this._quotaEvictionPending[e] = !1, this.shiftAndExecuteNext(e);
			},
			onStart: () => {},
			onComplete: () => {},
			onError: () => {}
		};
	}
	getFlushOp(e, t, n) {
		return this.log(`queuing "${e}" remove ${t}-${n}`), {
			label: "remove",
			execute: () => {
				this.removeExecutor(e, t, n);
			},
			onStart: () => {},
			onComplete: () => {
				let r = this.tracks[e]?.buffer;
				this.log(`Remove request ${t}-${n} from ${e} Source Buffer complete > buffer: ${r ? _m(Z.getBuffered(r)) : "(detached)"}`), this.hls.trigger(V.BUFFER_FLUSHED, {
					type: e,
					start: t,
					end: n
				});
			},
			onError: (r) => {
				this.warn(`Failed to remove ${t}-${n} from "${e}" SourceBuffer`, r), this.hls.trigger(V.BUFFER_FLUSHED, {
					type: e,
					start: 0,
					end: 0,
					error: r
				});
			}
		};
	}
	onBufferFlushing(e, t) {
		let { type: n, startOffset: r, endOffset: i } = t;
		n && n !== "audio" || this.unblockAudio(), n ? this.append(this.getFlushOp(n, r, i), n) : this.sourceBuffers.forEach(([e]) => {
			e && this.append(this.getFlushOp(e, r, i), e);
		});
	}
	onFragParsed(e, t) {
		let { frag: n, part: r, chunkMeta: i } = t, a = [], o = r ? r.elementaryStreams : n.elementaryStreams;
		o[W.AUDIOVIDEO] ? a.push("audiovideo") : (o[W.AUDIO] && a.push("audio"), o[W.VIDEO] && a.push("video")), a.length === 0 && this.log(`Fragments must have at least one ElementaryStreamType set. ${n.type} ${n.level} ${r ? `part: ${r.index} of ` : ""}sn: ${n.sn}`), this.blockBuffers(() => {
			let e = self.performance.now();
			n.stats.buffering.end = e, r && (r.stats.buffering.end = e);
			let t = r ? r.stats : n.stats;
			this.checkAppendProgress(n, r, i, a), this.hls && (this.hls.trigger(V.FRAG_BUFFERED, {
				frag: n,
				part: r,
				stats: t,
				id: n.type,
				chunkMeta: i
			}), !r && n.gap && t.retry && this.log(`Nothing buffered for ${n.type} level: ${n.level} sn: ${n.sn} retries ${t.retry}`));
		}, a).catch((e) => {
			this.warn(`Fragment buffered callback ${e.message}`);
		});
	}
	onFragChanged(e, t) {
		let n = this.hls?.config;
		if (!n) return;
		let { backBufferLength: r, frontBufferFlushThreshold: i } = n;
		this.trimBuffers(i, r, t.frag, t.previousFrag);
		let a = t.frag.elementaryStreams, { appendErrors: o } = this, s = this.appendError?.sourceBufferName;
		Object.keys(a).forEach((e) => {
			a[e] && (o[e] = 0, e === s && (this.appendError = void 0), e === "audio" || e === "video" ? (o.audiovideo = 0, s === "audiovideo" && (this.appendError = void 0)) : (o.audio = 0, o.video = 0, s !== "audiovideo" && (this.appendError = void 0)));
		});
	}
	get bufferedToEnd() {
		return this.sourceBufferCount > 0 && !this.sourceBuffers.some(([e]) => {
			if (e) {
				let t = this.tracks[e];
				if (t) return !t.ended || t.ending;
			}
			return !1;
		});
	}
	onBufferEos(e, t) {
		this.sourceBuffers.forEach(([e]) => {
			if (e) {
				let n = this.tracks[e];
				t.type && t.type !== e || (n.ending = !0, n.ended || (n.ended = !0, this.log(`${e} buffer reached EOS`)));
			}
		});
		let n = this.overrides?.endOfStream !== !1;
		this.allTracksEnding ? (this.unblockAudio(), n ? (this.log("Queueing EOS"), this.blockUntilOpen(() => {
			if (this.tracksEnded(), !this.allTracksEnding) {
				this.log("EOS cancelled");
				return;
			}
			let { mediaSource: e } = this;
			e?.readyState === "open" ? (this.log("Calling mediaSource.endOfStream()"), e.endOfStream(), this.hls.trigger(V.BUFFERED_TO_END, void 0)) : e && this.log(`Could not call mediaSource.endOfStream(). mediaSource.readyState: ${e.readyState}`);
		})) : (this.tracksEnded(), this.hls.trigger(V.BUFFERED_TO_END, void 0))) : t.type === "video" && this.unblockAudio();
	}
	get allTracksEnding() {
		return this.sourceBufferCount > 0 && !this.sourceBuffers.some(([e]) => {
			var t;
			return e && !((t = this.tracks[e]) != null && t.ended);
		});
	}
	tracksEnded() {
		this.sourceBuffers.forEach(([e]) => {
			if (e !== null) {
				let t = this.tracks[e];
				t && (t.ending = !1);
			}
		});
	}
	onLevelUpdated(e, { details: t }) {
		t.fragments.length && (this.details = t, this.updateDuration());
	}
	updateDuration() {
		this.blockUntilOpen(this.updateDurationSync);
	}
	onError(e, t) {
		if (t.details === B.BUFFER_APPEND_ERROR && t.frag) {
			let e = t.errorAction?.nextAutoLevel;
			R(e) && e !== t.frag.level && this.resetAppendErrors();
		}
	}
	getBackBufferEvictionTarget(e, t, n) {
		let { media: r } = this;
		return r ? this.fragmentTracker.getBackBufferEvictionEnd(r.currentTime, n, t) : 0;
	}
	getFragmentAppendProgress(e) {
		let t = dh(e), n = this.fragmentAppendProgress[t];
		return n?.stats !== e.stats && (n = {
			stats: e.stats,
			progressed: !1,
			errored: !1,
			fullyBuffered: Object.create(null)
		}, this.fragmentAppendProgress[t] = n), n;
	}
	checkAppendProgress(e, t, n, r) {
		if (t || !mn(e) || e.gap || n.iframe || n.partial) return;
		let i = dh(e), a = this.fragmentAppendProgress[i];
		delete this.fragmentAppendProgress[i];
		let o = e.stats.buffering;
		if (o.start && !o.first) return;
		let s = a?.stats === e.stats ? a : void 0;
		if (s != null && s.errored) return;
		let c = r.length > 0 && r.every((e) => s?.fullyBuffered[e] === !0);
		if (s != null && s.progressed || c) {
			delete this.appendsWithoutProgress[i];
			return;
		}
		if (!s && r.length === 0) return;
		let l = (this.appendsWithoutProgress[i] || 0) + 1, u = this.hls;
		l >= u.config.appendErrorMaxRetry ? delete this.appendsWithoutProgress[i] : this.appendsWithoutProgress[i] = l, this.warn(`Fragment ${e.sn} of ${e.type} playlist ${e.level} appended ${l} time${l > 1 ? "s" : ""} without buffered range growth`), u.trigger(V.ERROR, {
			type: z.MEDIA_ERROR,
			details: B.BUFFER_APPEND_NO_PROGRESS,
			fatal: !1,
			frag: e,
			chunkMeta: n,
			parent: e.type,
			appendsWithoutProgress: l,
			error: /* @__PURE__ */ Error(`Fragment append did not increase buffered coverage (${l})`)
		});
	}
	resetAppendProgress() {
		this.fragmentAppendProgress = Object.create(null), this.appendsWithoutProgress = Object.create(null);
	}
	resetAppendErrors() {
		this.appendErrors = {
			audio: 0,
			video: 0,
			audiovideo: 0
		}, this.appendError = void 0;
	}
	trimBuffers(e, t, n, r) {
		let { hls: i, details: a, media: o } = this;
		if (!o || a === null || !this.sourceBufferCount) return;
		let s = i.config, c = o.currentTime, l = a.levelTargetDuration;
		t = a.live && s.liveBackBufferLength !== null ? s.liveBackBufferLength : t;
		let u = -1e400;
		if (R(t) && t >= 0) {
			let e = Math.max(t, l);
			u = Math.floor(c / l) * l - e;
		}
		if (n) {
			let e = this.getLoopBackBufferFlushEnd(n, r ?? null);
			e > 0 && (u = Math.max(u, e));
		}
		if (u > 0 && this.flushBackBuffer(c, l, u), R(e) && e > 0) {
			let t = Math.max(s.maxBufferLength, e), n = Math.max(t, l), r = Math.floor(c / l) * l + n;
			this.flushFrontBuffer(c, l, r);
		}
	}
	getLoopBackBufferFlushEnd(e, t) {
		let { media: n } = this;
		if (this.hls?.config.loopBackBufferFlush === !1 || !(n != null && n.loop) || !t || e.level <= t.level) return 0;
		let { video: r, audiovideo: i } = e.elementaryStreams;
		if (r != null && r.partial || i != null && i.partial) return 0;
		let a = this.getEarliestElementaryStreamStart(e) - rh;
		return a <= 0 ? 0 : (this.log(`Flushing lower quality back buffer for loop: level ${e.level}, range [0-${a.toFixed(3)}]`), a);
	}
	getEarliestElementaryStreamStart(e) {
		let { audio: t, video: n, audiovideo: r } = e.elementaryStreams, i = e.start;
		return r ? i = Math.min(i, r.startDTS) : (t && (i = Math.min(i, t.startDTS)), n && (i = Math.min(i, n.startDTS))), i;
	}
	flushBackBuffer(e, t, n) {
		this.sourceBuffers.forEach(([e, t]) => {
			if (t) {
				let a = Z.getBuffered(t);
				if (a.length > 0 && n > a.start(0)) {
					var r, i;
					this.hls.trigger(V.BACK_BUFFER_REACHED, { bufferEnd: n });
					let t = this.tracks[e];
					if ((r = this.details) != null && r.live) this.hls.trigger(V.LIVE_BACK_BUFFER_REACHED, { bufferEnd: n });
					else if (t != null && t.ended && !((i = this.media) != null && i.loop && this.hls?.config.loopBackBufferFlush !== !1)) {
						this.log(`Cannot flush ${e} back buffer while SourceBuffer is in ended state`);
						return;
					}
					this.hls.trigger(V.BUFFER_FLUSHING, {
						startOffset: 0,
						endOffset: n,
						type: e
					});
				}
			}
		});
	}
	flushFrontBuffer(e, t, n) {
		this.sourceBuffers.forEach(([t, r]) => {
			if (r) {
				let i = Z.getBuffered(r), a = i.length;
				if (a < 2) return;
				let o = i.start(a - 1), s = i.end(a - 1);
				if (n > o || e >= o && e <= s) return;
				this.hls.trigger(V.BUFFER_FLUSHING, {
					startOffset: o,
					endOffset: 1e400,
					type: t
				});
			}
		});
	}
	getDurationAndRange() {
		let { details: e, mediaSource: t } = this;
		if (!e || !this.media || t?.readyState !== "open") return null;
		let n = e.edge;
		if (e.live && this.hls.config.liveDurationInfinity) {
			if (e.fragments.length && t.setLiveSeekableRange) {
				let t = Math.max(0, e.fragmentStart);
				return {
					duration: 1e400,
					start: t,
					end: Math.max(t, n)
				};
			}
			return { duration: 1e400 };
		}
		let r = this.overrides?.duration;
		if (r) return R(r) ? { duration: r } : null;
		let i = this.media.duration;
		return n > (R(t.duration) ? t.duration : 0) && n > i || !R(i) ? { duration: n } : null;
	}
	updateMediaSource({ duration: e, start: t, end: n }) {
		let r = this.mediaSource;
		r && this.media && r.readyState === "open" && (r.duration !== e && (R(e) && this.log(`Updating MediaSource duration to ${e.toFixed(3)}`), r.duration = e), t !== void 0 && n !== void 0 && (this.log(`MediaSource duration is set to ${r.duration}. Setting seekable range to ${t}-${n}.`), r.setLiveSeekableRange(t, n)));
	}
	get tracksReady() {
		let e = this.pendingTrackCount;
		return e > 0 && (e >= this.bufferCodecEventsTotal || this.isPending(this.tracks.audiovideo));
	}
	checkPendingTracks() {
		let { bufferCodecEventsTotal: e, pendingTrackCount: t, tracks: n } = this;
		if (this.log(`checkPendingTracks (pending: ${t} codec events expected: ${e}) ${du(n)}`), this.tracksReady) {
			let e = this.transferData?.tracks;
			e && Object.keys(e).length ? this.attachTransferred() : this.createSourceBuffers();
		}
	}
	bufferCreated() {
		if (this.sourceBufferCount) {
			let e = {};
			this.sourceBuffers.forEach(([t, n]) => {
				if (t) {
					let r = this.tracks[t];
					e[t] = {
						buffer: n,
						container: r.container,
						codec: r.codec,
						supplemental: r.supplemental,
						levelCodec: r.levelCodec,
						id: r.id,
						metadata: r.metadata
					};
				}
			}), this.hls.trigger(V.BUFFER_CREATED, { tracks: e }), this.log(`SourceBuffers created. Running queue: ${this.operationQueue}`), this.sourceBuffers.forEach(([e]) => {
				this.executeNext(e);
			});
		} else {
			let e = /* @__PURE__ */ Error("could not create source buffer for media codec(s)");
			this.hls.trigger(V.ERROR, {
				type: z.MEDIA_ERROR,
				details: B.BUFFER_INCOMPATIBLE_CODECS_ERROR,
				fatal: !0,
				error: e,
				reason: e.message
			});
		}
	}
	createSourceBuffers() {
		let { tracks: e, sourceBuffers: t, mediaSource: n } = this;
		if (!n) throw Error("createSourceBuffers called when mediaSource was null");
		for (let i in e) {
			let a = i, o = e[a];
			if (this.isPending(o)) {
				let e = this.getTrackCodec(o, a), i = `${o.container};codecs=${e}`;
				o.codec = e, this.log(`creating sourceBuffer(${i})${this.currentOp(a) ? " Queued" : ""} ${du(o)}`);
				try {
					let e = n.addSourceBuffer(i), r = lh(a);
					t[r] = [a, e], o.buffer = e;
				} catch (e) {
					var r;
					this.error(`error while trying to add sourceBuffer: ${e.message}`), this.shiftAndExecuteNext(a), (r = this.operationQueue) == null || r.removeBlockers(), delete this.tracks[a], this.hls.trigger(V.ERROR, {
						type: z.MEDIA_ERROR,
						details: B.BUFFER_ADD_CODEC_ERROR,
						fatal: !1,
						error: e,
						sourceBufferName: a,
						mimeType: i,
						parent: o.id
					});
					return;
				}
				this.trackSourceBuffer(a, o);
			}
		}
		try {
			this.updateDurationSync();
		} catch (e) {
			this.warn("Update duration sync", e);
		}
		this.bufferCreated();
	}
	clearBufferAppendTimeoutId(e) {
		e && (self.clearTimeout(e.bufferAppendTimeoutId), e.bufferAppendTimeoutId = void 0);
	}
	getTrackCodec(e, t) {
		let n = e.supplemental, r = e.codec;
		n && (t === "video" || t === "audiovideo") && tl(n, "video") && (r = ul(r, n));
		let i = dl(r, e.levelCodec);
		return i ? t.slice(0, 5) === "audio" ? ll(i, this.appendSource) : i : "";
	}
	trackSourceBuffer(e, t) {
		let n = t.buffer;
		if (!n) return;
		let r = this.getTrackCodec(t, e);
		this.tracks[e] = {
			buffer: n,
			codec: r,
			container: t.container,
			levelCodec: t.levelCodec,
			supplemental: t.supplemental,
			metadata: t.metadata,
			id: t.id,
			listeners: []
		}, this.removeBufferListeners(e), this.addBufferListener(e, "updatestart", this.onSBUpdateStart), this.addBufferListener(e, "updateend", this.onSBUpdateEnd), this.addBufferListener(e, "error", this.onSBUpdateError), this.appendSource && this.addBufferListener(e, "bufferedchange", (e, t) => {
			let n = t.removedRanges;
			n != null && n.length && (this.log(`${e} buffer removed ${_m(n)}`), this.hls.trigger(V.BUFFER_FLUSHED, {
				type: e,
				start: n.start(0),
				end: n.end(n.length - 1)
			}));
		});
	}
	get mediaSrc() {
		let e = this.media;
		if (e) return (e.src ? e : e.querySelector?.call(e, "source") || e).src;
	}
	isMediaSourceReplaced(e = this._objectUrl) {
		if (!e) return !1;
		let t = this.media?.currentSrc, n = this.mediaSrc;
		return !!t && t !== e || !!n && n !== e;
	}
	onSBUpdateStart(e) {
		let t = this.currentOp(e);
		t && t.onStart();
	}
	onSBUpdateEnd(e) {
		var t;
		if (this.mediaSource?.readyState === "closed") {
			this.resetBuffer(e);
			return;
		}
		let n = this.currentOp(e);
		n && (n.onComplete(), (t = this.tracks[e]) != null && (t = t.buffer) != null && t.updating ? (this.log(`${e} SourceBuffer updating on "updateend"`), this.blockUntilOpen(() => {
			this.shiftAndExecuteNext(e);
		})) : this.shiftAndExecuteNext(e));
	}
	onSBUpdateError(e, t) {
		let n = this.mediaSource?.readyState, r = /* @__PURE__ */ Error(`${e} SourceBuffer error. MediaSource readyState: ${n}`);
		r.name = nh, this.error(`${r.message}`, t), this.hls.trigger(V.ERROR, {
			type: z.MEDIA_ERROR,
			details: B.BUFFER_APPENDING_ERROR,
			sourceBufferName: e,
			error: r,
			fatal: !1
		});
		let i = this.currentOp(e);
		i && i.onError(r);
	}
	updateTimestampOffset(e, t, n, r, i, a) {
		let o = t - e.timestampOffset;
		Math.abs(o) >= n && (this.log(`Updating ${r} SourceBuffer timestampOffset to ${t} (sn: ${i} cc: ${a})`), e.timestampOffset = t);
	}
	removeExecutor(e, t, n) {
		let { media: r, mediaSource: i } = this, a = this.tracks[e], o = a?.buffer;
		if (!r || !i || !o) throw Error(`Attempting to remove from the ${e} SourceBuffer, but it does not exist`);
		let s = R(r.duration) ? r.duration : 1e400, c = R(i.duration) ? i.duration : 1e400, l = Math.max(0, t);
		if (l >= c) {
			var u;
			(u = this.currentOp(e)) == null || u.onComplete(), this.shiftAndExecuteNext(e);
			return;
		}
		let d = Math.min(n, s, c);
		if (d > l && (!a.ending || a.ended)) a.ended = !1, this.log(`Removing [${l},${d}] from the ${e} SourceBuffer`), o.remove(l, d);
		else throw Error(`Cannot remove ${d <= l ? `invalid range (${l} >= ${d}) ` : ""}from the ${e} SourceBuffer${a.ending ? " while track ending" : ""}`);
	}
	appendExecutor(e, t) {
		let n = this.tracks[t], r = n?.buffer;
		if (!r) throw new ah(`Attempting to append to the ${t} SourceBuffer, but it does not exist`);
		if (n.ending = !1, n.ended = !1, this.hls.config.appendTimeout !== 1e400) {
			let e = this.calculateAppendTimeoutTime(r);
			n.bufferAppendTimeoutId = self.setTimeout(() => this.appendTimeoutHandler(t, r, e), e);
		}
		r.appendBuffer(e);
	}
	appendTimeoutHandler(e, t, n) {
		this.log(`Received timeout after ${n}ms for append on ${e} source buffer. Aborting and triggering error.`);
		try {
			t.abort();
		} catch {
			this.log(`Failed to abort append on ${e} source buffer after timeout.`);
		}
		let r = this.currentOp(e);
		r && r.onError(/* @__PURE__ */ Error(`${e}-append-timeout`));
	}
	calculateAppendTimeoutTime(e) {
		let t = nf;
		this.details && (t = this.details.levelTargetDuration);
		let n = 2 * t * 1e3;
		if (this.media === null) return n;
		let r = Z.bufferInfo(e, this.media.currentTime, 0);
		return r.len ? (n = Math.max(r.len * 1e3, n), Math.max(this.hls.config.appendTimeout, n)) : n;
	}
	blockUntilOpen(e) {
		if (this.isUpdating() || this.isQueued()) this.blockBuffers(e).catch((e) => {
			this.warn(`SourceBuffer blocked callback ${e}`);
		});
		else try {
			e();
		} catch (e) {
			this.warn(`Callback run without blocking ${this.operationQueue} ${e}`);
		}
	}
	isUpdating() {
		return this.sourceBuffers.some(([e, t]) => e && t.updating);
	}
	isQueued() {
		return this.sourceBuffers.some(([e]) => e && !!this.currentOp(e));
	}
	isPending(e) {
		return !!e && !e.buffer;
	}
	isAudioBlocked() {
		return this.currentOp("audio")?.label === "block-audio";
	}
	isAudioBlocking() {
		return this.operationQueue ? this.operationQueue.audioBlocking() : !1;
	}
	blockBuffers(e, t = this.sourceBufferTypes) {
		if (!t.length) return this.log("Blocking operation requested, but no SourceBuffers exist"), Promise.resolve().then(e);
		let { operationQueue: n } = this, r = t.length === 2 && this.isAudioBlocking() ? ["video"] : t, i = r.map((e) => this.appendBlocker(e));
		return Promise.all(i).then((t) => {
			if (n === this.operationQueue) try {
				e();
			} finally {
				this.stepOperationQueue(r);
			}
		});
	}
	stepOperationQueue(e) {
		e.forEach((e) => {
			let t = this.tracks[e]?.buffer;
			!t || t.updating || e === "audio" && this.isAudioBlocked() || this.shiftAndExecuteNext(e);
		});
	}
	append(e, t, n) {
		this.operationQueue && this.operationQueue.append(e, t, n);
	}
	insertNext(e, t) {
		this.operationQueue && this.operationQueue.insertNext(e, t);
	}
	appendBlocker(e) {
		if (this.operationQueue) return this.operationQueue.appendBlocker(e);
	}
	currentOp(e) {
		return this.operationQueue ? this.operationQueue.current(e) : null;
	}
	executeNext(e) {
		e && this.operationQueue && this.operationQueue.executeNext(e);
	}
	shiftAndExecuteNext(e) {
		this.operationQueue && this.operationQueue.shiftAndExecuteNext(e);
	}
	get pendingTrackCount() {
		return Object.keys(this.tracks).reduce((e, t) => e + +!!this.isPending(this.tracks[t]), 0);
	}
	get sourceBufferCount() {
		return this.sourceBuffers.reduce((e, [t]) => e + +!!t, 0);
	}
	get sourceBufferTypes() {
		return this.sourceBuffers.map(([e]) => e).filter((e) => !!e);
	}
	addBufferListener(e, t, n) {
		let r = this.tracks[e];
		if (!r) return;
		let i = r.buffer;
		if (!i) return;
		let a = n.bind(this, e);
		r.listeners.push({
			event: t,
			listener: a
		}), gm(i, t, a);
	}
	removeBufferListeners(e) {
		let t = this.tracks[e];
		if (!t) return;
		let n = t.buffer;
		n && (t.listeners.forEach((e) => {
			Q(n, e.event, e.listener);
		}), t.listeners.length = 0);
	}
};
function sh(e) {
	let t = e.querySelectorAll("source");
	[].slice.call(t).forEach((t) => {
		e.removeChild(t);
	});
}
function ch(e, t) {
	let n = self.document.createElement("source");
	n.type = "video/mp4", n.src = t, e.appendChild(n);
}
function lh(e) {
	return +(e === "audio");
}
function uh(e, t) {
	return `${e ? "" : " - triggering recovery"}${t ? " with HTMLMediaElement Error: " + t.message : ""}`;
}
function dh(e) {
	return `${e.type}_${e.sn}_${e.level}`;
}
function fh(e, t) {
	let { start: n, end: r } = t, i = 0;
	for (let t = 0; t < e.length; t++) {
		let a = e[t];
		if (a.start >= r) break;
		let o = Math.max(n, a.start), s = Math.min(r, a.end);
		s > o && (i += s - o);
	}
	return i;
}
function ph(e, t) {
	return t.duration - e <= .05;
}
var mh = {
	NOT_LOADED: "NOT_LOADED",
	APPENDING: "APPENDING",
	PARTIAL: "PARTIAL",
	OK: "OK"
}, hh = class {
	constructor(e) {
		this.activePartLists = Object.create(null), this.endListFragments = Object.create(null), this.fragments = Object.create(null), this.timeRanges = Object.create(null), this.bufferPadding = .2, this.hls = void 0, this.hasGaps = !1, this.hls = e, this._registerListeners();
	}
	_registerListeners() {
		let { hls: e } = this;
		e && (e.on(V.MANIFEST_LOADING, this.onManifestLoading, this), e.on(V.BUFFER_APPENDED, this.onBufferAppended, this), e.on(V.FRAG_BUFFERED, this.onFragBuffered, this), e.on(V.FRAG_LOADED, this.onFragLoaded, this));
	}
	_unregisterListeners() {
		let { hls: e } = this;
		e && (e.off(V.MANIFEST_LOADING, this.onManifestLoading, this), e.off(V.BUFFER_APPENDED, this.onBufferAppended, this), e.off(V.FRAG_BUFFERED, this.onFragBuffered, this), e.off(V.FRAG_LOADED, this.onFragLoaded, this));
	}
	destroy() {
		this._unregisterListeners(), this.hls = this.fragments = this.activePartLists = this.endListFragments = this.timeRanges = null;
	}
	getAppendedFrag(e, t) {
		let n = this.activePartLists[t];
		if (n) for (let t = n.length; t--;) {
			let r = n[t];
			if (!r) break;
			if (r.start <= e && e <= r.end && r.loaded) return r;
		}
		return this.getBufferedFrag(e, t);
	}
	getBufferedFrag(e, t) {
		return this.getFragAtPos(e, t, !0);
	}
	getFragAtPos(e, t, n) {
		let { fragments: r } = this, i = Object.keys(r);
		for (let a = i.length; a--;) {
			let o = r[i[a]];
			if (o?.body.type === t && (!n || o.buffered)) {
				let t = o.body;
				if (t.start <= e && e <= t.end) return t;
			}
		}
		return null;
	}
	detectEvictedFragments(e, t, n, r, i, a) {
		this.timeRanges && (this.timeRanges[e] = t);
		let o = i?.fragment.sn || -1;
		Object.keys(this.fragments).forEach((i) => {
			let s = this.fragments[i];
			if (!s || !this.hls) return;
			let c = s.body;
			if (o >= c.sn) return;
			if (!s.buffered && (!s.loaded || a)) {
				c.type === n && this.removeFragment(c);
				return;
			}
			let l = s.range[e];
			if (l) {
				if (l.time.length === 0) this.removeFragment(c);
				else if (l.time.some((e) => {
					let n = !this.isTimeBuffered(e.startPTS, e.endPTS, t);
					return n && this.removeFragment(c), n;
				}), r && r !== c && mc()) {
					let e = r.elementaryStreams.video?.endPTS, t = c.elementaryStreams.video?.startPTS;
					if (e && t && s.range.video) {
						let n = t - e;
						n < 0 && n > -.1 && (this.removeFragment(c), this.hls.trigger(V.BUFFER_FLUSHING, {
							startOffset: e + .004,
							endOffset: 1e400,
							type: "video"
						}));
					}
				}
			}
		});
	}
	detectPartialFragments(e) {
		let t = this.timeRanges, { frag: n, part: r, id: i } = e;
		if (!t || !mn(n)) return;
		let a = _h(n), o = this.fragments[a];
		if (!o || o.buffered && n.gap) return;
		let s = !n.relurl;
		Object.keys(t).forEach((e) => {
			let a = n.elementaryStreams[e];
			if (!a) return;
			let c = t[e], l = s || a.partial === !0;
			o.range[e] = this.getBufferedTimes(n, r, l, c), this.detectEvictedFragments(e, c, i, n, r);
		}), o.loaded = null;
		let c = Object.keys(o.range);
		if (c.length) {
			if (this.bufferedEnd(o, n), gh(o) || this.removeParts(n.sn - 1, n.type), !r) {
				let e = Math.min(.004, n.duration);
				c.some((t) => {
					let r = o.range[t]?.time, i = r.length === 0 || r.length === 1 && r[0].endPTS - r[0].startPTS < e;
					return i && this.addAsGap(n), i;
				});
			}
		} else this.removeFragment(n);
	}
	addAsGap(e) {
		e.gap = !0, this.removeFragment(e), this.fragBuffered(e, !0);
	}
	bufferedEnd(e, t) {
		e.buffered = !0, (e.body.endList = t.endList || e.body.endList) && !t.gap && (this.endListFragments[e.body.type] = e);
	}
	removeParts(e, t) {
		let n = this.activePartLists[t];
		n && (this.activePartLists[t] = eg(n, (t) => t.fragment.sn >= e));
	}
	fragBuffered(e, t) {
		let n = _h(e), r = this.fragments[n];
		return !r && t && (r = this.fragments[n] = {
			body: e,
			appendedPTS: null,
			loaded: null,
			buffered: !1,
			range: Object.create(null)
		}, e.gap && (this.hasGaps = !0)), r && (r.loaded = null, this.bufferedEnd(r, e)), r;
	}
	getBufferedTimes(e, t, n, r) {
		let i = {
			time: [],
			partial: n
		}, a = e.start, o = e.end, s = e.minEndPTS || o, c = e.maxStartPTS || a;
		for (let e = 0; e < r.length; e++) {
			let t = r.start(e) - this.bufferPadding, n = r.end(e) + this.bufferPadding;
			if (c >= t && s <= n) {
				i.time.push({
					startPTS: Math.max(a, r.start(e)),
					endPTS: Math.min(o, r.end(e))
				});
				break;
			}
			if (a < n && o > t) {
				let t = Math.max(a, r.start(e)), n = Math.min(o, r.end(e));
				n > t && (i.partial = !0, i.time.push({
					startPTS: t,
					endPTS: n
				}));
			} else if (o <= t) break;
		}
		return i;
	}
	getPartialFragment(e) {
		let t = null, n, r, i, a = 0, { bufferPadding: o, fragments: s } = this;
		return Object.keys(s).forEach((c) => {
			let l = s[c];
			l && gh(l) && (r = l.body.start - o, i = l.body.end + o, e >= r && e <= i && (n = Math.min(e - r, i - e), a <= n && (t = l.body, a = n)));
		}), t;
	}
	isEndListAppended(e) {
		let t = this.endListFragments[e];
		return t !== void 0 && (t.buffered || gh(t));
	}
	getState(e) {
		let t = _h(e), n = this.fragments[t];
		return n ? n.buffered ? gh(n) ? mh.PARTIAL : mh.OK : mh.APPENDING : mh.NOT_LOADED;
	}
	isTimeBuffered(e, t, n) {
		let r, i;
		for (let a = 0; a < n.length; a++) {
			if (r = n.start(a) - this.bufferPadding, i = n.end(a) + this.bufferPadding, e >= r && t <= i) return !0;
			if (t <= r) return !1;
		}
		return !1;
	}
	onManifestLoading() {
		this.removeAllFragments();
	}
	onFragLoaded(e, t) {
		if (!mn(t.frag) || t.frag.bitrateTest) return;
		let n = t.frag, r = t.part ? null : t, i = _h(n);
		this.fragments[i] = {
			body: n,
			appendedPTS: null,
			loaded: r,
			buffered: !1,
			range: Object.create(null)
		};
	}
	onBufferAppended(e, t) {
		let { frag: n, part: r, timeRanges: i } = t;
		if (!mn(n)) return;
		let a = n.type;
		if (r) {
			let e = this.activePartLists[a];
			e || (this.activePartLists[a] = e = []), e.push(r);
		}
		this.timeRanges = i;
	}
	onFragBuffered(e, t) {
		this.detectPartialFragments(t);
	}
	hasFragment(e) {
		let t = _h(e);
		return !!this.fragments[t];
	}
	hasFragments(e) {
		let { fragments: t } = this, n = Object.keys(t);
		if (!e) return n.length > 0;
		for (let r = n.length; r--;) if (t[n[r]]?.body.type === e) return !0;
		return !1;
	}
	hasParts(e) {
		var t;
		return !!((t = this.activePartLists[e]) != null && t.length);
	}
	getBackBufferEvictionEnd(e, t, n) {
		let { fragments: r } = this, i = 0, a = 0, o = Object.keys(r);
		for (let s = 0; s < o.length; s++) {
			let c = r[o[s]];
			if (!c || !c.buffered || c.body.type !== t) continue;
			let l = c.body;
			if (l.gap) return 0;
			let u = l.hasStats && l.stats.loaded || l.byteLength || l.bitrate && l.bitrate * 8 * l.duration;
			if (l.end <= e && u && (i += u, a = Math.max(a, l.end), i >= n)) return a;
		}
		return a > 0 ? a : 0;
	}
	removeFragmentsInRange(e, t, n, r, i) {
		(!r || this.hasGaps) && Object.keys(this.fragments).forEach((a) => {
			let o = this.fragments[a];
			if (!o) return;
			let s = o.body;
			s.type !== n || r && !s.gap || s.start < t && s.end > e && (o.buffered || i) && this.removeFragment(s);
		});
	}
	removeFragment(e) {
		let t = _h(e);
		e.clearElementaryStreamInfo();
		let n = this.activePartLists[e.type];
		if (n) {
			let t = e.sn;
			this.activePartLists[e.type] = eg(n, (e) => e.fragment.sn !== t);
		}
		delete this.fragments[t], e.endList && delete this.endListFragments[e.type];
	}
	gapFragments() {
		return this.hasGaps ? Object.keys(this.fragments).map((e) => this.fragments[e]?.body).filter((e) => !!(e != null && e.gap)) : [];
	}
	removeAllFragments() {
		var e;
		this.fragments = Object.create(null), this.endListFragments = Object.create(null), this.activePartLists = Object.create(null), this.hasGaps = !1;
		let t = (e = this.hls) == null || (e = e.latestLevelDetails) == null ? void 0 : e.partList;
		t && t.forEach((e) => e.clearElementaryStreamInfo());
	}
};
function gh(e) {
	var t, n, r, i;
	return e.buffered && !!(e.body.gap || (t = e.range.video) != null && t.partial || (n = e.range.audio) != null && n.partial || (r = e.range.audiovideo) != null && r.partial || (i = e.range.subs) != null && i.partial);
}
function _h(e) {
	return `${e.type}_${e.level}_${e.sn}`;
}
function eg(e, t) {
	return e.filter((e) => {
		let n = t(e);
		return n || e.clearElementaryStreamInfo(), n;
	});
}
var tg = class {
	constructor(e, t, n) {
		this.subtle = void 0, this.aesIV = void 0, this.aesMode = void 0, this.subtle = e, this.aesIV = t, this.aesMode = n;
	}
	decrypt(e, t) {
		switch (this.aesMode) {
			case sf.cbc: return this.subtle.decrypt({
				name: "AES-CBC",
				iv: this.aesIV
			}, t, e);
			case sf.ctr: return this.subtle.decrypt({
				name: "AES-CTR",
				counter: this.aesIV,
				length: 64
			}, t, e);
			default: throw Error(`[AESCrypto] invalid aes mode ${this.aesMode}`);
		}
	}
};
function ng(e) {
	let t = e.byteLength, n = t && new DataView(e.buffer).getUint8(t - 1);
	return n ? e.slice(0, t - n) : e;
}
var rg = class {
	constructor() {
		this.rcon = [
			0,
			1,
			2,
			4,
			8,
			16,
			32,
			64,
			128,
			27,
			54
		], this.subMix = [
			/* @__PURE__ */ new Uint32Array(256),
			/* @__PURE__ */ new Uint32Array(256),
			/* @__PURE__ */ new Uint32Array(256),
			/* @__PURE__ */ new Uint32Array(256)
		], this.invSubMix = [
			/* @__PURE__ */ new Uint32Array(256),
			/* @__PURE__ */ new Uint32Array(256),
			/* @__PURE__ */ new Uint32Array(256),
			/* @__PURE__ */ new Uint32Array(256)
		], this.sBox = /* @__PURE__ */ new Uint32Array(256), this.invSBox = /* @__PURE__ */ new Uint32Array(256), this.key = /* @__PURE__ */ new Uint32Array(), this.ksRows = 0, this.keySize = 0, this.keySchedule = void 0, this.invKeySchedule = void 0, this.initTable();
	}
	uint8ArrayToUint32Array_(e) {
		let t = new DataView(e), n = /* @__PURE__ */ new Uint32Array(4);
		for (let e = 0; e < 4; e++) n[e] = t.getUint32(e * 4);
		return n;
	}
	initTable() {
		let e = this.sBox, t = this.invSBox, n = this.subMix, r = n[0], i = n[1], a = n[2], o = n[3], s = this.invSubMix, c = s[0], l = s[1], u = s[2], d = s[3], f = /* @__PURE__ */ new Uint32Array(256), p = 0, m = 0, h = 0;
		for (h = 0; h < 256; h++) h < 128 ? f[h] = h << 1 : f[h] = h << 1 ^ 283;
		for (h = 0; h < 256; h++) {
			let n = m ^ m << 1 ^ m << 2 ^ m << 3 ^ m << 4;
			n = n >>> 8 ^ n & 255 ^ 99, e[p] = n, t[n] = p;
			let s = f[p], h = f[s], g = f[h], _ = f[n] * 257 ^ n * 16843008;
			r[p] = _ << 24 | _ >>> 8, i[p] = _ << 16 | _ >>> 16, a[p] = _ << 8 | _ >>> 24, o[p] = _, _ = g * 16843009 ^ h * 65537 ^ s * 257 ^ p * 16843008, c[n] = _ << 24 | _ >>> 8, l[n] = _ << 16 | _ >>> 16, u[n] = _ << 8 | _ >>> 24, d[n] = _, p ? (p = s ^ f[f[f[g ^ s]]], m ^= f[f[m]]) : p = m = 1;
		}
	}
	expandKey(e) {
		let t = this.uint8ArrayToUint32Array_(e), n = !0, r = 0;
		for (; r < t.length && n;) n = t[r] === this.key[r], r++;
		if (n) return;
		this.key = t;
		let i = this.keySize = t.length;
		if (i !== 4 && i !== 6 && i !== 8) throw Error("Invalid aes key size=" + i);
		let a = this.ksRows = (i + 6 + 1) * 4, o, s, c = this.keySchedule = new Uint32Array(a), l = this.invKeySchedule = new Uint32Array(a), u = this.sBox, d = this.rcon, f = this.invSubMix, p = f[0], m = f[1], h = f[2], g = f[3], _, v;
		for (o = 0; o < a; o++) o < i ? _ = c[o] = t[o] : (v = _, o % i === 0 ? (v = v << 8 | v >>> 24, v = u[v >>> 24] << 24 | u[v >>> 16 & 255] << 16 | u[v >>> 8 & 255] << 8 | u[v & 255], v ^= d[o / i | 0] << 24) : i > 6 && o % i === 4 && (v = u[v >>> 24] << 24 | u[v >>> 16 & 255] << 16 | u[v >>> 8 & 255] << 8 | u[v & 255]), c[o] = _ = (c[o - i] ^ v) >>> 0);
		for (s = 0; s < a; s++) o = a - s, v = s & 3 ? c[o] : c[o - 4], s < 4 || o <= 4 ? l[s] = v : l[s] = p[u[v >>> 24]] ^ m[u[v >>> 16 & 255]] ^ h[u[v >>> 8 & 255]] ^ g[u[v & 255]], l[s] = l[s] >>> 0;
	}
	networkToHostOrderSwap(e) {
		return e << 24 | (e & 65280) << 8 | (e & 0xff0000) >> 8 | e >>> 24;
	}
	decrypt(e, t, n) {
		let r = this.keySize + 6, i = this.invKeySchedule, a = this.invSBox, o = this.invSubMix, s = o[0], c = o[1], l = o[2], u = o[3], d = this.uint8ArrayToUint32Array_(n), f = d[0], p = d[1], m = d[2], h = d[3], g = new Int32Array(e), _ = new Int32Array(g.length), v, y, b, x, S, C, w, T, E, D, O, k, A, j, M = this.networkToHostOrderSwap;
		for (; t < g.length;) {
			for (E = M(g[t]), D = M(g[t + 1]), O = M(g[t + 2]), k = M(g[t + 3]), S = E ^ i[0], C = k ^ i[1], w = O ^ i[2], T = D ^ i[3], A = 4, j = 1; j < r; j++) v = s[S >>> 24] ^ c[C >> 16 & 255] ^ l[w >> 8 & 255] ^ u[T & 255] ^ i[A], y = s[C >>> 24] ^ c[w >> 16 & 255] ^ l[T >> 8 & 255] ^ u[S & 255] ^ i[A + 1], b = s[w >>> 24] ^ c[T >> 16 & 255] ^ l[S >> 8 & 255] ^ u[C & 255] ^ i[A + 2], x = s[T >>> 24] ^ c[S >> 16 & 255] ^ l[C >> 8 & 255] ^ u[w & 255] ^ i[A + 3], S = v, C = y, w = b, T = x, A += 4;
			v = a[S >>> 24] << 24 ^ a[C >> 16 & 255] << 16 ^ a[w >> 8 & 255] << 8 ^ a[T & 255] ^ i[A], y = a[C >>> 24] << 24 ^ a[w >> 16 & 255] << 16 ^ a[T >> 8 & 255] << 8 ^ a[S & 255] ^ i[A + 1], b = a[w >>> 24] << 24 ^ a[T >> 16 & 255] << 16 ^ a[S >> 8 & 255] << 8 ^ a[C & 255] ^ i[A + 2], x = a[T >>> 24] << 24 ^ a[S >> 16 & 255] << 16 ^ a[C >> 8 & 255] << 8 ^ a[w & 255] ^ i[A + 3], _[t] = M(v ^ f), _[t + 1] = M(x ^ p), _[t + 2] = M(b ^ m), _[t + 3] = M(y ^ h), f = E, p = D, m = O, h = k, t += 4;
		}
		return _.buffer;
	}
}, ig = class {
	constructor(e, t, n) {
		this.subtle = void 0, this.key = void 0, this.aesMode = void 0, this.subtle = e, this.key = t, this.aesMode = n;
	}
	expandKey() {
		let e = ag(this.aesMode);
		return this.subtle.importKey("raw", this.key, { name: e }, !1, ["encrypt", "decrypt"]);
	}
};
function ag(e) {
	switch (e) {
		case sf.cbc: return "AES-CBC";
		case sf.ctr: return "AES-CTR";
		default: throw Error(`[FastAESKey] invalid aes mode ${e}`);
	}
}
var og = 16, sg = class {
	constructor(e, t) {
		if (this.logEnabled = !0, this.decryptRange = void 0, this.subtle = null, this.softwareDecrypter = null, this.key = null, this.fastAesKey = null, this.remainderData = null, this.currentIV = null, this.currentResult = null, this.useSoftware = void 0, this.enableSoftwareAES = void 0, this.enableSoftwareAES = e.enableSoftwareAES, t !== !0) try {
			let e = self.crypto;
			e && (this.subtle = e.subtle || e.webkitSubtle);
		} catch {}
		this.useSoftware = !this.subtle;
	}
	destroy() {
		this.subtle = null, this.softwareDecrypter = null, this.key = null, this.fastAesKey = null, this.remainderData = null, this.currentIV = null, this.currentResult = null;
	}
	isSync() {
		return this.useSoftware;
	}
	flush() {
		let { currentResult: e, remainderData: t } = this;
		if (!e || t) return this.reset(), null;
		let n = new Uint8Array(e);
		this.reset();
		let r = this.decryptRange;
		return r ? r.start === 0 && r.end >= n.length ? n : n.slice(r.start, r.end) : ng(n);
	}
	reset() {
		this.currentResult = null, this.currentIV = null, this.remainderData = null, this.softwareDecrypter &&= null;
	}
	decrypt(e, t, n, r, i) {
		return this.decryptRange = i, this.useSoftware || i ? new Promise((i, a) => {
			let o = ArrayBuffer.isView(e) ? e : new Uint8Array(e);
			this.softwareDecrypt(o, t, n, r);
			let s = this.flush();
			s ? i(s.buffer) : a(/* @__PURE__ */ Error("[softwareDecrypt] Failed to decrypt data"));
		}) : this.webCryptoDecrypt(new Uint8Array(e), t, n, r);
	}
	softwareDecrypt(e, t, n, r) {
		let { currentIV: i, currentResult: a, remainderData: o } = this;
		if (r !== sf.cbc || t.byteLength !== 16) return K.warn("SoftwareDecrypt: can only handle AES-128-CBC"), null;
		this.logOnce("JS AES decrypt"), o && (e = tc(o, e), this.remainderData = null);
		let s = this.getValidChunk(e);
		if (!s.length) return null;
		i && (n = i);
		let c = this.softwareDecrypter;
		(c ||= this.softwareDecrypter = new rg()).expandKey(t);
		let l = a;
		return this.currentResult = c.decrypt(s.buffer, 0, n), this.currentIV = s.slice(-16).buffer, l || null;
	}
	webCryptoDecrypt(e, t, n, r) {
		if (this.key !== t || !this.fastAesKey) {
			if (!this.subtle) return Promise.resolve(this.onWebCryptoError(e, t, n, r));
			this.key = t, this.fastAesKey = new ig(this.subtle, t, r);
		}
		return this.fastAesKey.expandKey().then((t) => this.subtle ? (this.logOnce("WebCrypto AES decrypt"), new tg(this.subtle, new Uint8Array(n), r).decrypt(e.buffer, t)) : Promise.reject(/* @__PURE__ */ Error("web crypto not initialized"))).catch((i) => (K.warn(`[decrypter]: WebCrypto Error, disable WebCrypto API, ${i.name}: ${i.message}`), this.onWebCryptoError(e, t, n, r)));
	}
	onWebCryptoError(e, t, n, r) {
		let i = this.enableSoftwareAES;
		if (i) {
			this.useSoftware = !0, this.logEnabled = !0, this.softwareDecrypt(e, t, n, r);
			let i = this.flush();
			if (i) return i.buffer;
		}
		throw Error("WebCrypto" + (i ? " and softwareDecrypt" : "") + ": failed to decrypt data");
	}
	getValidChunk(e) {
		let t = e, n = e.length - e.length % og;
		return n !== e.length && (t = e.slice(0, n), this.remainderData = e.slice(n)), t;
	}
	logOnce(e) {
		this.logEnabled &&= (K.log(`[decrypter]: ${e}`), !1);
	}
}, cg = 2 ** 17, lg = class {
	constructor(e) {
		this.config = void 0, this.loader = null, this.partLoadTimeout = -1, this.config = e;
	}
	destroy() {
		this.loader &&= (this.loader.destroy(), null);
	}
	abort() {
		this.loader && this.loader.abort();
	}
	load(e, t, n, r) {
		let i = e.url;
		if (!i) return Promise.reject(new pg({
			type: z.NETWORK_ERROR,
			details: B.FRAG_LOAD_ERROR,
			fatal: !1,
			frag: e,
			error: /* @__PURE__ */ Error(`Fragment does not have a ${i ? "part list" : "url"}`),
			networkDetails: null
		}));
		this.abort();
		let a = this.config, o = a.fLoader, s = a.loader;
		return new Promise((c, l) => {
			if (this.loader && this.loader.destroy(), e.gap) {
				if (e.tagList.some((e) => e[0] === "GAP")) {
					l(fg(e));
					return;
				}
				e.gap = !1;
			}
			let u = this.loader = o ? new o(a) : new s(a), d = ug(e, null, t);
			e.loader = u;
			let f = fr(a.fragLoadPolicy.default), p = {
				loadPolicy: f,
				timeout: f.maxLoadTimeMs,
				maxRetry: 0,
				retryDelay: 0,
				maxRetryDelay: 0,
				highWaterMark: e.sn === "initSegment" ? 1e400 : cg
			};
			u.stats.retry = e.stats.retry, e.stats = u.stats;
			let m = {
				onSuccess: (t, n, r, i) => {
					this.resetLoader(e, u);
					let a = t.data;
					r.resetIV && e.decryptdata && (e.decryptdata.iv = new Uint8Array(a.slice(0, 16)), a = a.slice(16)), c({
						frag: e,
						part: null,
						payload: a,
						networkDetails: i
					});
				},
				onError: (t, n, r, a) => {
					this.resetLoader(e, u), l(new pg({
						type: z.NETWORK_ERROR,
						details: B.FRAG_LOAD_ERROR,
						fatal: !1,
						frag: e,
						response: ar({
							url: i,
							data: void 0
						}, t),
						error: /* @__PURE__ */ Error(`HTTP Error ${t.code} ${t.text}`),
						networkDetails: r,
						stats: a
					}));
				},
				onAbort: (t, n, r) => {
					this.resetLoader(e, u), l(new pg({
						type: z.NETWORK_ERROR,
						details: B.INTERNAL_ABORTED,
						fatal: !1,
						frag: e,
						error: /* @__PURE__ */ Error("Aborted"),
						networkDetails: r,
						stats: t
					}));
				},
				onTimeout: (t, n, r) => {
					this.resetLoader(e, u), l(new pg({
						type: z.NETWORK_ERROR,
						details: B.FRAG_LOAD_TIMEOUT,
						fatal: !1,
						frag: e,
						error: /* @__PURE__ */ Error(`Timeout after ${p.timeout}ms`),
						networkDetails: r,
						stats: t
					}));
				}
			};
			if (n) {
				let t = this.gateProgress(n, r);
				m.onProgress = (n, r, i, a) => t({
					frag: e,
					part: null,
					payload: i,
					networkDetails: a
				});
			}
			u.load(d, p, m);
		});
	}
	gateProgress(e, t) {
		let n = e;
		if (t) {
			let r = [], i = !1;
			t.then(() => {
				i = !0, r.forEach((t) => e(t)), r.length = 0;
			}).catch(() => {}), n = (t) => {
				i ? e(t) : r.push(t);
			};
		}
		return n;
	}
	loadPart(e, t, n) {
		this.abort();
		let r = this.config, i = r.fLoader, a = r.loader;
		return new Promise((o, s) => {
			if (this.loader && this.loader.destroy(), e.gap || t.gap) {
				s(fg(e, t));
				return;
			}
			let c = this.loader = i ? new i(r) : new a(r), l = ug(e, t);
			e.loader = c;
			let u = fr(r.fragLoadPolicy.default), d = {
				loadPolicy: u,
				timeout: u.maxLoadTimeMs,
				maxRetry: 0,
				retryDelay: 0,
				maxRetryDelay: 0,
				highWaterMark: cg
			};
			t.stats = c.stats, c.load(l, d, {
				onSuccess: (r, i, a, s) => {
					this.resetLoader(e, c), this.updateStatsFromPart(e, t);
					let l = {
						frag: e,
						part: t,
						payload: r.data,
						networkDetails: s
					};
					n(l), o(l);
				},
				onError: (n, r, i, a) => {
					this.resetLoader(e, c), s(new pg({
						type: z.NETWORK_ERROR,
						details: B.FRAG_LOAD_ERROR,
						fatal: !1,
						frag: e,
						part: t,
						response: ar({
							url: l.url,
							data: void 0
						}, n),
						error: /* @__PURE__ */ Error(`HTTP Error ${n.code} ${n.text}`),
						networkDetails: i,
						stats: a
					}));
				},
				onAbort: (n, r, i) => {
					e.stats.aborted = t.stats.aborted, this.resetLoader(e, c), s(new pg({
						type: z.NETWORK_ERROR,
						details: B.INTERNAL_ABORTED,
						fatal: !1,
						frag: e,
						part: t,
						error: /* @__PURE__ */ Error("Aborted"),
						networkDetails: i,
						stats: n
					}));
				},
				onTimeout: (n, r, i) => {
					this.resetLoader(e, c), s(new pg({
						type: z.NETWORK_ERROR,
						details: B.FRAG_LOAD_TIMEOUT,
						fatal: !1,
						frag: e,
						part: t,
						error: /* @__PURE__ */ Error(`Timeout after ${d.timeout}ms`),
						networkDetails: i,
						stats: n
					}));
				}
			});
		});
	}
	updateStatsFromPart(e, t) {
		let n = e.stats, r = t.stats, i = r.total;
		if (n.loaded += r.loaded, i) {
			let r = Math.round(e.duration / t.duration), a = Math.min(Math.round(n.loaded / i), r), o = (r - a) * Math.round(n.loaded / a);
			n.total = n.loaded + o;
		} else n.total = Math.max(n.loaded, n.total);
		let a = n.loading, o = r.loading;
		a.start ? a.first += o.first - o.start : (a.start = o.start, a.first = o.first), a.end = o.end;
	}
	resetLoader(e, t) {
		e.loader = null, e.url = null, this.loader === t && (self.clearTimeout(this.partLoadTimeout), this.loader = null), t.destroy();
	}
};
function ug(e, t = null, n) {
	let r = t || e, i = {
		type: H.MEDIA_FRAGMENT,
		frag: e,
		part: t,
		responseType: "arraybuffer",
		url: r.url,
		headers: {},
		rangeStart: 0,
		rangeEnd: 0
	}, a = dg(e, t, n);
	return a.resetIV && (i.resetIV = !0), a.byteRange && (i.rangeStart = a.byteRange.start, i.rangeEnd = a.byteRange.end), i;
}
function dg(e, t = null, n) {
	let r = {}, i = t || e, a = i.byteRangeStartOffset, o = i.byteRangeEndOffset;
	if (R(a) && R(o)) {
		if ((e.sn === "initSegment" || n) && function(e) {
			return e === "AES-128" || e === "AES-256";
		}(e.decryptdata?.method)) {
			let e = Math.floor(a / 16) * 16, t = Math.ceil(o / 16) * 16;
			r.decryptRange = {
				start: a - e,
				end: o - e
			}, e >= 16 && (r.resetIV = !0, e -= 16), r.byteRange = {
				start: e,
				end: t
			};
		} else r.byteRange = {
			start: a,
			end: o
		};
	}
	return r;
}
function fg(e, t) {
	let n = /* @__PURE__ */ Error(`GAP ${e.gap ? "tag" : "attribute"} found`), r = {
		type: z.MEDIA_ERROR,
		details: B.FRAG_GAP,
		fatal: !1,
		frag: e,
		error: n,
		networkDetails: null
	};
	return t && (r.part = t), (t || e).stats.aborted = !0, new pg(r);
}
var pg = class extends Error {
	constructor(e) {
		super(e.error.message), this.data = void 0, this.data = e;
	}
}, mg = class extends ei {
	constructor(e, t) {
		super(e, t), this._boundTick = void 0, this._tickTimer = null, this._tickInterval = null, this._tickCallCount = 0, this._boundTick = this.tick.bind(this);
	}
	destroy() {
		this.onHandlerDestroying(), this.onHandlerDestroyed();
	}
	onHandlerDestroying() {
		this.clearNextTick(), this.clearInterval();
	}
	onHandlerDestroyed() {}
	hasInterval() {
		return !!this._tickInterval;
	}
	hasNextTick() {
		return !!this._tickTimer;
	}
	setInterval(e) {
		return !this._tickInterval && (this._tickCallCount = 0, this._tickInterval = self.setInterval(this._boundTick, e), !0);
	}
	clearInterval() {
		return this._tickInterval ? (self.clearInterval(this._tickInterval), this._tickInterval = null, !0) : !1;
	}
	clearNextTick() {
		return this._tickTimer ? (self.clearTimeout(this._tickTimer), this._tickTimer = null, !0) : !1;
	}
	tick() {
		this._tickCallCount++, this._tickCallCount === 1 ? (this.doTick(), this._tickCallCount > 1 && this.tickImmediate(), this._tickCallCount = 0) : (this.log(`possible exception thrown in task-loop (${this.constructor.name}.doTick)`), this._tickCallCount = 0);
	}
	tickImmediate() {
		this.clearNextTick(), this._tickTimer = self.setTimeout(this._boundTick, 0);
	}
	doTick() {}
}, hg = class {
	constructor(e, t, n, r = 0, i = -1, a = !1, o, s, c) {
		this.level = void 0, this.sn = void 0, this.part = void 0, this.id = void 0, this.size = void 0, this.partial = void 0, this.iframe = void 0, this.duration = void 0, this.decryptRange = void 0, this.transmuxing = gg(), this.buffering = {
			audio: gg(),
			video: gg(),
			audiovideo: gg()
		}, this.level = e, this.sn = t, this.id = n, this.size = r, this.part = i, this.partial = a, this.duration = o || 0, this.decryptRange = c, this.iframe = s || !1;
	}
};
function gg() {
	return {
		start: 0,
		executeStart: 0,
		executeEnd: 0,
		end: 0
	};
}
function _g(e, t) {
	for (let n = 0, r = e.length; n < r; n++) if (e[n]?.cc === t) return e[n];
	return null;
}
function e_(e, t) {
	let n = e.start + t;
	e.setStart(n);
}
function t_(e, t) {
	let n = t.fragments;
	for (let t = 0, r = n.length; t < r; t++) e_(n[t], e);
	t.fragmentHint && e_(t.fragmentHint, e), t.alignedSliding = !0;
}
function n_(e, t, n) {
	e && (r_(t, e, n), t.alignedSliding || i_(t, e, n), !t.alignedSliding && !t.skippedSegments && im(e, t, !1, n));
}
function r_(e, t, n) {
	if (!function(e, t) {
		return !!(e && t.startCC < e.endCC && t.endCC > e.startCC);
	}(t, e)) return;
	let r = Math.min(t.endCC, e.endCC), i = _g(t.fragments, r), a = _g(e.fragments, r);
	if (!i || !a) return;
	let o = i.start - a.start;
	n.log(`Aligning playlists using dicontinuity sequence ${r} (diff: ${o})`), t_(o, e);
}
function i_(e, t, n) {
	if (!e.hasProgramDateTime || !t.hasProgramDateTime) return;
	let r = e.fragments, i = t.fragments;
	if (!r.length || !i.length) return;
	let a, o, s = Math.min(t.endCC, e.endCC);
	t.startCC < s && e.startCC < s && (a = _g(i, s), o = _g(r, s)), a && o || (a = i[Math.floor(i.length / 2)] || i.filter((e) => !!e)[0], o = _g(r, a.cc) || r[Math.floor(r.length / 2)]);
	let c = a.programDateTime, l = o.programDateTime;
	if (!c || !l) return;
	let u = (l - c) / 1e3;
	if (Math.abs(u) > Math.max(60, e.totalduration)) {
		n.log(`Cannot align playlists using PDT without overlap (${Math.abs(u)} > ${e.totalduration})`);
		return;
	}
	let d = u - (o.start - a.start);
	n.log(`Aligning playlists using PDT (diff: ${d})`), t_(d, e);
}
var $ = {
	STOPPED: "STOPPED",
	IDLE: "IDLE",
	KEY_LOADING: "KEY_LOADING",
	FRAG_LOADING: "FRAG_LOADING",
	FRAG_LOADING_WAITING_RETRY: "FRAG_LOADING_WAITING_RETRY",
	PARSING: "PARSING",
	PARSED: "PARSED",
	ENDED: "ENDED",
	ERROR: "ERROR",
	WAITING_LEVEL: "WAITING_LEVEL"
}, a_ = class extends mg {
	constructor(e, t, n, r, i) {
		super(r, e.logger), this.hls = void 0, this.fragPrevious = null, this.fragCurrent = null, this.fragPlaying = null, this.fragmentTracker = void 0, this.transmuxer = null, this._state = $.STOPPED, this.playlistType = void 0, this.media = null, this.mediaBuffer = null, this.config = void 0, this.bitrateTest = !1, this.lastCurrentTime = 0, this.nextLoadPosition = 0, this.startPosition = -1, this.startTimeOffset = null, this.retryDate = 0, this.levels = null, this.fragmentLoader = void 0, this.initFragmentLoader = void 0, this.keyLoader = void 0, this.levelLastLoaded = null, this.startFragRequested = !1, this.decrypter = void 0, this.initPTS = [], this.buffering = !0, this.loadingParts = !1, this.loopSn = void 0, this.onMediaSeeking = () => {
			let { config: e, fragCurrent: t, media: n, mediaBuffer: r, state: i } = this, a = n ? n.currentTime : 0, o = Z.bufferInfo(r || n, a, e.maxBufferHole), s = o.len;
			if (this.log(`Media seeking to ${a}, state: ${i}, ${s ? "in" : "out of"} buffer`), this.state === $.ENDED) this.resetLoadingState();
			else if (t) {
				let n = e.maxFragLookUpTolerance, r = t.start - n, i = t.start + t.duration + n;
				if (!s || i < o.start || r > o.end) {
					let e = a < r, n = a > i;
					(e || n) && ((t.loader || t.type === U.SUBTITLE) && (n || !this.isFragmentNearlyDownloaded(t)) ? (this.log(`Cancelling fragment load for seek (sn: ${t.sn}) - ${e ? "backward" : "forward"} seek`), t.abortRequests(), this.resetLoadingState()) : this.fragPrevious = null);
				}
			}
			if (n) {
				var c;
				if ((c = this.hls) != null && c.hasEnoughToStart && !s && a !== this.startPosition && this.fragmentTracker.removeFragmentsInRange(a, 1e400, this.playlistType, !0), a > this.lastCurrentTime && (this.lastCurrentTime = a), !this.loadingParts) {
					let e = Math.max(o.end, a), t = this.shouldLoadParts(this.getLevelDetails(), e);
					t && (this.log(`LL-Part loading ON after seeking to ${a} with buffer @${e}`), this.loadingParts = t);
				}
			}
			let l = !Z.isBuffered(n, a);
			(!this.hls.hasEnoughToStart || l) && (this.log(`Setting ${l ? "startPosition" : "nextLoadPosition"} to ${a} for seek without enough to start`), this.nextLoadPosition = a, l ? this.startPosition = a : this.lastCurrentTime = a), s < 1 && this.state === $.IDLE && this.tickImmediate();
		}, this.onMediaEnded = () => {
			this.log("setting startPosition to 0 because media ended"), this.startPosition = this.nextLoadPosition = this.lastCurrentTime = 0;
		}, this.playlistType = i, this.hls = e, this.fragmentLoader = new lg(e.config), this.initFragmentLoader = new lg(e.config), this.keyLoader = n, this.fragmentTracker = t, this.config = e.config, this.decrypter = new sg(e.config);
	}
	registerListeners() {
		let { hls: e } = this;
		e.on(V.MEDIA_ATTACHED, this.onMediaAttached, this), e.on(V.MEDIA_DETACHING, this.onMediaDetaching, this), e.on(V.MANIFEST_LOADING, this.onManifestLoading, this), e.on(V.MANIFEST_LOADED, this.onManifestLoaded, this), e.on(V.ERROR, this.onError, this);
	}
	unregisterListeners() {
		let { hls: e } = this;
		e.off(V.MEDIA_ATTACHED, this.onMediaAttached, this), e.off(V.MEDIA_DETACHING, this.onMediaDetaching, this), e.off(V.MANIFEST_LOADING, this.onManifestLoading, this), e.off(V.MANIFEST_LOADED, this.onManifestLoaded, this), e.off(V.ERROR, this.onError, this);
	}
	doTick() {}
	onTickEnd() {
		let { media: e } = this;
		e != null && e.readyState && e.seeking === !1 && (this.lastCurrentTime = e.currentTime);
	}
	startLoad(e) {}
	stopLoad() {
		if (this.state === $.STOPPED) return;
		this.fragmentLoader.abort(), this.initFragmentLoader.abort(), this.keyLoader.abort(this.playlistType);
		let e = this.fragCurrent;
		e != null && e.loader && (e.abortRequests(), this.fragmentTracker.removeFragment(e)), this.resetTransmuxer(), this.fragCurrent = null, this.fragPrevious = null, this.clearInterval(), this.clearNextTick(), this.state = $.STOPPED;
	}
	get startPositionValue() {
		let { nextLoadPosition: e, startPosition: t } = this;
		if (t === -1 && e) {
			let t = this.getLevelDetails();
			return t != null && t.live ? (this.hls.liveSyncPosition || t.fragmentStart) + this.timelineOffset : e;
		}
		return t;
	}
	get bufferingEnabled() {
		return this.buffering;
	}
	get backtrackFragment() {}
	set backtrackFragment(e) {}
	get couldBacktrack() {
		return !1;
	}
	set couldBacktrack(e) {}
	pauseBuffering() {
		this.buffering = !1;
	}
	resumeBuffering() {
		this.buffering = !0;
	}
	get inFlightFrag() {
		return {
			frag: this.fragCurrent,
			state: this.state
		};
	}
	_streamEnded(e, t) {
		if (t.live || !this.media) return !1;
		let n = e.end || 0, r = this.config.timelineOffset || 0;
		if (n <= r) return !1;
		let i = e.buffered;
		this.config.maxBufferHole && i && i.length > 1 && (e = Z.bufferedInfo(i, e.start, 0));
		let a = e.nextStart;
		if (a && a > r && a < t.edge || this.media.currentTime < e.start) return !1;
		let o = t.partList;
		if (o != null && o.length) {
			let e = o[o.length - 1];
			return Z.isBuffered(this.media, e.start + e.duration / 2);
		}
		let s = t.fragments[t.fragments.length - 1];
		return this.fragmentTracker.isEndListAppended(s.type);
	}
	getLevelDetails() {
		if (this.levels && this.levelLastLoaded !== null) return this.levelLastLoaded.details;
	}
	get timelineOffset() {
		let e = this.config.timelineOffset;
		return e ? this.getLevelDetails()?.appliedTimelineOffset || e : 0;
	}
	onMediaAttached(e, t) {
		let n = this.media = this.mediaBuffer = t.media;
		gm(n, "seeking", this.onMediaSeeking), gm(n, "ended", this.onMediaEnded);
		let r = this.config;
		this.levels && r.autoStartLoad && this.state === $.STOPPED && this.startLoad(r.startPosition);
	}
	onMediaDetaching(e, t) {
		this.fragPlaying = null;
		let n = !!t.transferMedia, r = this.media;
		if (r === null) return;
		if (r.ended && (this.log("MSE detaching and video ended, reset startPosition"), this.startPosition = this.lastCurrentTime = 0), Q(r, "seeking", this.onMediaSeeking), Q(r, "ended", this.onMediaEnded), this.media = this.mediaBuffer = null, this.loopSn = void 0, n) {
			this.resetLoadingState(), this.resetTransmuxer();
			return;
		}
		this.loadingParts = !1;
		let { fragmentTracker: i } = this, a = i.gapFragments();
		i.removeAllFragments(), a.forEach((e) => i.addAsGap(e)), this.stopLoad();
	}
	onManifestLoading() {
		this.initPTS = [], this.fragPlaying = this.levels = this.levelLastLoaded = this.fragCurrent = null, this.lastCurrentTime = this.nextLoadPosition = 0, this.startPosition = -1, this.startFragRequested = !1;
	}
	onError(e, t) {}
	onManifestLoaded(e, t) {
		this.startTimeOffset = t.startTimeOffset;
	}
	onHandlerDestroying() {
		this.stopLoad(), this.transmuxer &&= (this.transmuxer.destroy(), null), super.onHandlerDestroying(), this.hls = this.onMediaSeeking = this.onMediaEnded = null;
	}
	onHandlerDestroyed() {
		this.state = $.STOPPED, this.fragmentLoader && this.fragmentLoader.destroy(), this.initFragmentLoader && this.initFragmentLoader.destroy(), this.keyLoader && this.keyLoader.destroy(), this.decrypter && this.decrypter.destroy(), this.hls = this.decrypter = this.keyLoader = null, this.fragmentLoader = this.initFragmentLoader = this.fragmentTracker = null, super.onHandlerDestroyed();
	}
	loadFragment(e, t, n) {
		this.startFragRequested = !0, this._loadFragForPlayback(e, t, n);
	}
	_loadFragForPlayback(e, t, n) {
		this._doFragLoad(e, t, n, (e) => {
			let t = e.frag;
			if (this.fragContextChanged(t)) {
				this.warn(`${t.type} sn: ${t.sn}${e.part ? " part: " + e.part.index : ""} of ${this.fragInfo(t, !1, e.part)} was dropped during download.`), this.fragmentTracker.removeFragment(t);
				return;
			}
			let n = ++t.stats.chunkCount;
			this.log(`load progress ${t.type} sn: ${t.sn}${e.part ? " part: " + e.part.index : ""} of ${this.fragInfo(t, !1, e.part)} chunk: ${n}`), this._handleFragmentLoadProgress(e);
		}).then((e) => {
			if (!e) return;
			let t = this.state, n = e.frag;
			this.fragContextChanged(n) ? (t === $.FRAG_LOADING || !this.fragCurrent && t === $.PARSING) && (this.fragmentTracker.removeFragment(n), this.state = $.IDLE) : ("payload" in e && (this.log(`Loaded ${n.type} sn: ${n.sn} of ${this.playlistLabel()} ${n.level} (bytes ${n.stats.loaded})`), this.hls.trigger(V.FRAG_LOADED, e)), this._handleFragmentLoadComplete(e));
		}).catch((t) => {
			this.state !== $.STOPPED && this.state !== $.ERROR && (this.log(`Frag error ${e.type} sn:${e.sn} cc:${e.cc}: ${t?.message || t}`), this.resetFragmentLoading(e));
		});
	}
	clearTrackerIfNeeded(e) {
		let { fragmentTracker: t } = this;
		if (t.getState(e) === mh.APPENDING) {
			let n = e.type, r = this.getFwdBufferInfo(this.mediaBuffer, n), i = Math.max(e.duration, r ? r.len : this.config.maxBufferLength), a = this.backtrackFragment;
			((a ? e.sn - a.sn : 0) === 1 || this.reduceMaxBufferLength(i, e.duration)) && t.removeFragment(e);
		} else this.mediaBuffer?.buffered.length === 0 ? t.removeAllFragments() : t.hasParts(e.type) && (t.detectPartialFragments({
			frag: e,
			part: null,
			stats: e.stats,
			id: e.type
		}), t.getState(e) === mh.PARTIAL && t.removeFragment(e));
	}
	checkLiveUpdate(e) {
		if (e.updated && !e.live) {
			let t = this.fragmentTracker, n = e.fragments[e.fragments.length - 1];
			if (n.endList && !t.isEndListAppended(this.playlistType)) {
				let e = t.getPartialFragment(n.end);
				e && (t.removeFragment(e), t.fragBuffered(n, !0));
			}
			t.detectPartialFragments({
				frag: n,
				part: null,
				stats: n.stats,
				id: n.type
			});
		}
		e.fragments[0] || (e.deltaUpdateFailed = !0);
	}
	waitForLive(e) {
		let t = e.details;
		return t?.live && t.type !== "EVENT" && t.advancedDateTime !== void 0 && (t.expired || this.loadingParts && t.partsExpired || t.misses < 3 && t.partEnd <= this.getLoadPosition());
	}
	flushMainBuffer(e, t, n = null) {
		if (!(e - t)) return;
		let r = {
			startOffset: e,
			endOffset: t,
			type: n
		};
		this.hls.trigger(V.BUFFER_FLUSHING, r);
	}
	_loadInitSegment(e) {
		let { hls: t } = this;
		return this.initFragmentLoader.abort(), t.trigger(V.FRAG_LOADING, {
			frag: e,
			targetBufferTime: 0
		}), this.initFragmentLoader.load(e).then((e) => {
			let t = e.frag;
			if (!this.levels || !gn(t, this.fragCurrent?.initSegment)) throw new pg({
				type: z.NETWORK_ERROR,
				details: B.INTERNAL_ABORTED,
				error: /* @__PURE__ */ Error("init load aborted"),
				fatal: !1,
				frag: t,
				networkDetails: null
			});
			return e;
		}).then((e) => {
			let { frag: n, payload: r } = e, i = n.decryptdata;
			if (r && r.byteLength > 0 && i != null && i.key && i.iv && cf(i.method)) {
				let a = self.performance.now(), { decryptRange: o } = dg(n, null, this.iframesOnly);
				return this.decrypter.decrypt(new Uint8Array(r), i.key.buffer, i.iv.buffer, lf(i.method), o).catch((e) => {
					throw t.trigger(V.ERROR, {
						type: z.MEDIA_ERROR,
						details: B.FRAG_DECRYPT_ERROR,
						fatal: !1,
						error: e,
						reason: e.message,
						frag: n
					}), this.fragmentLoader.abort(), e;
				}).then((r) => {
					let i = self.performance.now();
					return t.trigger(V.FRAG_DECRYPTED, {
						frag: n,
						part: null,
						payload: r,
						stats: {
							tstart: a,
							tdecrypt: i
						}
					}), e.payload = r, this.completeInitSegmentLoad(e);
				});
			}
			return this.completeInitSegmentLoad(e);
		});
	}
	completeInitSegmentLoad(e) {
		let t = e.frag.stats;
		e.frag.data = new Uint8Array(e.payload), t.parsing.start = t.buffering.start = self.performance.now(), t.parsing.end = t.buffering.end = self.performance.now();
	}
	loadInitSegmentIfNeeded(e) {
		let { initSegment: t } = e;
		if (!this.bitrateTest && mn(e) && t && !t.data) {
			var n;
			return (t.encrypted && !((n = t.decryptdata) != null && n.key) ? this.keyLoader.load(t).then(() => this._loadInitSegment(t)) : this._loadInitSegment(t)).catch((t) => {
				throw this.state === $.STOPPED || this.state === $.ERROR || ("data" in t && (this.fragmentLoader.abort(), this.handleFragLoadError(t, e)), this.resetFragmentLoading(e)), t;
			});
		}
	}
	unhandledEncryptionError(e, t) {
		var n, r;
		let i = e.tracks;
		if (i && !t.encrypted && ((n = i.audio) != null && n.encrypted || (r = i.video) != null && r.encrypted) && (!this.config.emeEnabled || !this.keyLoader.emeController)) {
			let e = this.media, n = /* @__PURE__ */ Error("EME not supported (light build)");
			return this.warn(n.message), !e || e.mediaKeys ? !1 : (this.hls.trigger(V.ERROR, {
				type: z.KEY_SYSTEM_ERROR,
				details: B.KEY_SYSTEM_NO_KEYS,
				fatal: !0,
				error: n,
				frag: t
			}), this.resetTransmuxer(), !0);
		}
		return !1;
	}
	fragContextChanged(e) {
		let { fragCurrent: t } = this;
		return !e || !gn(e, t);
	}
	fragBufferedComplete(e, t) {
		let n = this.mediaBuffer ? this.mediaBuffer : this.media;
		if (this.log(`Buffered ${e.type} sn: ${e.sn}${t ? " part: " + t.index : ""} of ${this.fragInfo(e, !1, t)} > buffer:${n ? _m(Z.getBuffered(n)) : "(detached)"})`), mn(e)) {
			if (e.type !== U.SUBTITLE) {
				let t = e.elementaryStreams;
				if (!Object.keys(t).some((e) => !!t[e])) {
					this.state = $.IDLE;
					return;
				}
			}
			let n = this.levels?.[e.level];
			n != null && n.fragmentError && (t || this.fragmentTracker.getState(e) !== mh.PARTIAL) && (this.log(`Resetting level fragment error count of ${n.fragmentError} on frag buffered`), n.fragmentError = 0, e.stats.retry = 0);
		}
		this.state = $.IDLE;
	}
	_handleFragmentLoadComplete(e) {
		let { transmuxer: t } = this;
		if (!t) return;
		let n = e.frag, { part: r, partsLoaded: i } = e, a = !i || i.length === 0 || i.some((e) => !e), { decryptRange: o } = dg(n, r), s = new hg(n.level, n.sn, n.stats.chunkCount + 1, 0, r ? r.index : -1, !a, n.duration, this.iframesOnly, o);
		this.log(`load complete ${n.type} sn: ${n.sn}${r ? " part: " + r.index : ""} of ${this.fragInfo(n, !1, r)}`), t.flush(s);
	}
	_handleFragmentLoadProgress(e) {}
	loadKeyFor(e, t, n) {
		var r;
		let i = null;
		return e.encrypted && !((r = e.decryptdata) != null && r.key) ? (this.log(`Loading key for ${e.sn} of [${t.startSN}-${t.endSN}], ${this.playlistLabel()} ${e.level}`), this.state = $.KEY_LOADING, i = this.keyLoader.load(e, n).then((e) => {
			if (!this.fragContextChanged(e.frag)) return this.hls.trigger(V.KEY_LOADED, e), this.state === $.KEY_LOADING && (this.state = $.IDLE), e;
		}), this.hls.trigger(V.KEY_LOADING, { frag: e })) : e.encrypted || (i = this.keyLoader.loadClear(e, t.encryptedFragments, this.startFragRequested)) && this.log(`[eme] blocking frag sn: ${e.sn} load until media-keys acquired`), i;
	}
	_doFragLoad(e, t, n = null, r) {
		this.fragCurrent = e;
		let i = t.details;
		if (!this.levels || !i) throw Error(`frag load aborted, missing level${i ? "" : " detail"}s`);
		let a = this.fragPrevious;
		if (!hn(e, a)) {
			let n = this.shouldLoadParts(t.details, e.end);
			n !== this.loadingParts && (this.log(`LL-Part loading ${n ? "ON" : "OFF"} loading sn ${a?.sn}->${e.sn}`), this.loadingParts = n);
		}
		if (n = Math.max(e.start, n || 0), this.loadingParts) {
			let o = i.partList;
			if (o && r) {
				n > i.fragmentEnd && i.fragmentHint && (e = i.fragmentHint);
				let s = this.getNextPart(o, e, n);
				if (s > -1) {
					let c = o[s];
					if (e = this.fragCurrent = c.fragment, !hn(e, a) && !this.shouldLoadParts(t.details, e.end)) return this.log(`LL-Part loading OFF @${this.playhead} next part: ${this.fragInfo(e, !1, c)}`), this.loadingParts = !1, Promise.resolve(null);
					if (!this.filterReplacedPrimary(c, t.details)) return Promise.resolve(null);
					let l = this.loadKeyFor(e, i);
					if (this.fragContextChanged(e)) return Promise.resolve(null);
					this.log(`Loading ${e.type} sn: ${e.sn} part: ${c.index} (${s}/${o.length - 1}) of ${this.fragInfo(e, !1, c)} cc: ${e.cc} [${i.startSN}-${i.endSN}], target: ${n}${c.byteRange.length ? ` range:${c.byteRange.join("-")}` : ""}`), this.nextLoadPosition = c.start + c.duration, this.state = $.FRAG_LOADING;
					let u, d = this.loadInitSegmentIfNeeded(e);
					if (l || d) {
						let n = !!l;
						u = Promise.all([l, d]).then(([i]) => n && (!i || this.fragContextChanged(i.frag)) ? null : this.doFragPartsLoad(e, c, t, r)).catch((t) => this.handleFragLoadError(t, e));
					} else u = this.doFragPartsLoad(e, c, t, r).catch((t) => this.handleFragLoadError(t, e));
					return this.hls.trigger(V.FRAG_LOADING, {
						frag: e,
						part: c,
						targetBufferTime: n
					}), this.fragCurrent === null ? Promise.reject(/* @__PURE__ */ Error("frag load aborted, context changed in FRAG_LOADING parts")) : u;
				}
				if (!e.url || this.loadedEndOfParts(o, n)) return Promise.resolve(null);
			}
		}
		if (this.loadingParts) this.log(`LL-Part loading OFF after next part miss @${n} Check buffer at sn: ${e.sn} loaded parts: ${i.partList?.filter((e) => e.loaded).map((e) => `[${e.start}-${e.end}]`)}`), this.loadingParts = !1;
		else if (!e.url) return Promise.resolve(null);
		if (!this.filterReplacedPrimary(e, t.details)) return Promise.resolve(null);
		let o = this.loadInitSegmentIfNeeded(e), s = this.loadKeyFor(e, i, o);
		if (this.fragContextChanged(e)) return this.log(`Context changed in KEY_LOADING sn: ${e.sn} ${e.relurl} > ${this.fragCurrent?.relurl}`), o?.catch(() => null), s?.catch(() => null), Promise.resolve(null);
		this.log(`Loading ${e.type} sn: ${e.sn} of ${this.fragInfo(e, !1)} cc: ${e.cc} ${"[" + i.startSN + "-" + i.endSN + "]"}, target: ${n}${e.byteRange.length ? ` range:${e.byteRange.join("-")}` : ""}`), R(e.sn) && !this.bitrateTest && (this.nextLoadPosition = e.start + e.duration), this.state = $.FRAG_LOADING;
		let c = this.config.progressive && e.type !== U.SUBTITLE, l;
		return l = c && s ? s.then((t) => !t || this.fragContextChanged(t.frag) ? null : this.fragmentLoader.load(e, this.iframesOnly, r, o)).catch((t) => this.handleFragLoadError(t, e)) : Promise.all([
			this.fragmentLoader.load(e, this.iframesOnly, c ? r : void 0, c ? o : void 0),
			s,
			o
		]).then(([e]) => (!c && r && r(e), e)).catch((t) => this.handleFragLoadError(t, e)), this.hls.trigger(V.FRAG_LOADING, {
			frag: e,
			targetBufferTime: n
		}), this.fragCurrent === null ? Promise.reject(/* @__PURE__ */ Error("frag load aborted, context changed in FRAG_LOADING")) : Promise.all([l, o]).then(([e]) => e);
	}
	doFragPartsLoad(e, t, n, r) {
		return new Promise((i, a) => {
			let o = [], s = n.details?.partList, c = (t) => {
				this.fragmentLoader.loadPart(e, t, r).then((r) => {
					o[t.index] = r;
					let a = r.part;
					this.hls.trigger(V.FRAG_LOADED, r);
					let l = cm(n.details, e.sn, t.index + 1) || lm(s, e.sn, t.index + 1);
					if (l) c(l);
					else return i({
						frag: e,
						part: a,
						partsLoaded: o
					});
				}).catch(a);
			};
			c(t);
		});
	}
	handleFragLoadError(e, t) {
		if ("data" in e) {
			let n = e.data;
			n.details === B.INTERNAL_ABORTED ? this.handleFragLoadAborted(t, n.part) : n.type === z.KEY_SYSTEM_ERROR && !n.fatal && (t.abortRequests(), this.resetStartWhenNotLoaded(), this.resetFragmentLoading(t)), n.frag === t ? this.hls.trigger(V.ERROR, n) : (n.frag && this.warn(`${n.details} error cascading from ${this.fragInfo(n.frag, !1, n.part)} to ${this.fragInfo(t, !1)}`), this.hls.trigger(V.ERROR, ar(ar({}, n), {}, { frag: t })));
		} else this.hls.trigger(V.ERROR, {
			type: z.OTHER_ERROR,
			details: B.INTERNAL_EXCEPTION,
			err: e,
			error: e,
			fatal: !0
		});
		return null;
	}
	_handleTransmuxerFlush(e) {
		let t = this.getCurrentContext(e);
		if (!t || this.state !== $.PARSING) {
			!this.fragCurrent && this.state !== $.STOPPED && this.state !== $.ERROR && (this.state = $.IDLE);
			return;
		}
		let { frag: n, part: r, level: i } = t, a = self.performance.now();
		n.stats.parsing.end = a, r && (r.stats.parsing.end = a);
		let o = this.getLevelDetails(), s = o && n.sn > o.endSN || this.shouldLoadParts(o, n.end);
		s !== this.loadingParts && (this.log(`LL-Part loading ${s ? "ON" : "OFF"} after parsing segment ending @${n.end}`), this.loadingParts = s), this.updateLevelTiming(n, r, i, e);
	}
	shouldLoadParts(e, t) {
		if (this.config.lowLatencyMode) {
			if (!e) return this.loadingParts;
			if (e.partList && !this.iframesOnly) {
				let n = e.partList[0];
				if (t >= n.end + (e.fragmentHint?.duration || 0) && this.playhead > n.start - n.fragment.duration) return !0;
			}
		}
		return !1;
	}
	getCurrentContext(e) {
		let { levels: t, fragCurrent: n } = this, { level: r, sn: i, part: a } = e;
		if (!(t != null && t[r])) return this.warn(`Levels object was unset while buffering fragment ${i} of ${this.playlistLabel()} ${r}. The current chunk will not be buffered.`), null;
		let o = t[r], s = o.details, c = a > -1 ? cm(s, i, a) : null, l = c ? c.fragment : sm(s, i, n);
		return l ? (n && n !== l && (l.stats = n.stats), {
			frag: l,
			part: c,
			level: o
		}) : null;
	}
	bufferFragmentData(e, t, n, r, i) {
		if (this.state !== $.PARSING) return;
		mn(t) && !this.fragContextChanged(t) && (this.fragPrevious = t);
		let { data1: a, data2: o } = e, s = a;
		if (o && (s = tc(a, o)), !s.length) return;
		let c = this.initPTS[t.cc], l = c ? -c.baseTime / c.timescale : void 0, u = {
			type: e.type,
			frag: t,
			part: n,
			chunkMeta: r,
			offset: l,
			parent: t.type,
			data: s
		};
		if (this.hls.trigger(V.BUFFER_APPENDING, u), e.dropped && e.independent && !n) {
			if (i) return;
			this.flushBufferGap(t);
		}
	}
	flushBufferGap(e) {
		let t = this.media;
		if (!t) return;
		if (!Z.isBuffered(t, t.currentTime)) {
			this.flushMainBuffer(0, e.start);
			return;
		}
		let n = t.currentTime, r = Z.bufferInfo(t, n, 0), i = e.duration, a = Math.min(this.config.maxFragLookUpTolerance * 2, i * .25), o = Math.max(Math.min(e.start - a, r.end - a), n + a);
		e.start - o > a && this.flushMainBuffer(o, e.start);
	}
	getFwdBufferInfo(e, t) {
		var n;
		let r = this.playhead, i = this.lastCurrentTime > r || (n = this.media) != null && n.paused ? 0 : this.config.maxBufferHole;
		return this.getFwdBufferInfoAtPos(e, r, t, i);
	}
	getFwdBufferInfoAtPos(e, t, n, r) {
		let i = Z.bufferInfo(e, t, r);
		if (i.len === 0 && i.nextStart !== void 0) {
			let a = this.fragmentTracker.getBufferedFrag(t, n);
			if (a && (a.gap || i.nextStart <= a.end && this.fragmentTracker.getState(a) !== mh.PARTIAL)) {
				let n = Math.max(Math.min(i.nextStart, a.end) - t, r);
				return Z.bufferInfo(e, t, n);
			}
		}
		return i;
	}
	getMaxBufferLength(e) {
		let { config: t } = this, n;
		return n = e ? Math.max(8 * t.maxBufferSize / e, t.maxBufferLength) : t.maxBufferLength, Math.min(n, t.maxMaxBufferLength);
	}
	exceedsMaxBuffer(e, t, n) {
		let r = e.nextStart;
		if (r && n.start > r) {
			let r = e.buffered;
			if (r) {
				let i = e.len, a = e.bufferedIndex;
				for (let e = r.length - 1; e > a; e--) r[e].start < n.start && (i += r[e].end - r[e].start);
				return i >= t;
			}
		}
		return !1;
	}
	reduceMaxBufferLength(e, t) {
		let n = this.config, r = Math.max(Math.min(e - t, n.maxBufferLength), t / 2), i = Math.max(e - t * 3, n.maxMaxBufferLength / 2, r);
		return i >= r && (n.maxMaxBufferLength = i, this.warn(`Reduce max buffer length to ${i}s`), !0);
	}
	getAppendedFrag(e) {
		let t = this.fragmentTracker ? this.fragmentTracker.getAppendedFrag(e, this.playlistType) : null;
		return t && "fragment" in t ? t.fragment : t;
	}
	getNextFragment(e, t) {
		let n = t.fragments, r = n.length;
		if (!r) return null;
		let { config: i } = this, a = t.fragmentStart, o = i.lowLatencyMode && !!t.partList, s = null;
		if (t.live) {
			let n = i.initialLiveManifestSize;
			if (r < n) return this.warn(`Not enough fragments to start playback (have: ${r}, need: ${n})`), null;
			if (!this.startFragRequested && o && !this.loadingParts && (this.log("LL-Part loading ON for initial live fragment"), this.loadingParts = !0), !t.PTSKnown && !this.startFragRequested && this.startPosition === -1 || e < a) {
				s = this.getInitialLiveFragment(t);
				let n = this.config.startPosition, r = this.hls.startPosition, i = this.hls.liveSyncPosition, o = s?.start || 0, c, l;
				if (r !== -1 && r >= a ? (c = r, l = r === n ? "config" : "next load start") : i ? (c = i, l = "live edge") : (c = e, l = "buffer pos"), c < o && (c = o, l = "live frag start"), c < a && (c = a, l = "playlist start"), this.startPosition != c || this.nextLoadPosition != c) {
					let u = t.live && !this.filterReplacedPrimary(s, t) ? -1 : c;
					this.log(`Setting startPosition to ${u} next load ${c} ${r === -1 ? "" : `(from ${n}) `}based on ${l}. live edge: ${i} live frag start: ${o} playlist start: ${a} buffer pos: ${e}`), this.startPosition = u, this.nextLoadPosition = c;
				}
			}
		} else e <= a && (s = n[0]);
		if (!s) {
			let n = this.loadingParts ? t.partEnd : t.fragmentEnd;
			s = this.getFragmentAtPosition(e, n, t);
		}
		let c = this.filterReplacedPrimary(s, t);
		return !c && s && (c = sd(t, s.sn)) && (this.nextLoadPosition = c.start), c;
	}
	isLoopLoading(e, t) {
		if (this.nextLoadPosition <= t) return !1;
		let n = this.fragmentTracker.getState(e);
		return !!(n === mh.OK || n === mh.PARTIAL && (e.gap || e.stats.retry > 1));
	}
	getNextFragmentLoopLoading(e, t, n, r, i) {
		let a = null;
		if (e.gap && (a = this.getNextFragment(this.nextLoadPosition, t)) && !a.gap && n.nextStart) {
			let e = this.getFwdBufferInfoAtPos(this.mediaBuffer ? this.mediaBuffer : this.media, n.nextStart, r, 0);
			if (e !== null && n.len + e.len >= i) {
				let e = a.sn;
				return this.loopSn !== e && (this.log(`buffer full after gaps in "${r}" playlist starting at sn: ${e}`), this.loopSn = e), null;
			}
		}
		return this.loopSn = void 0, a;
	}
	get primaryPrefetch() {
		return this.config, !1;
	}
	filterReplacedPrimary(e, t) {
		return e && (this.config, e);
	}
	getNextPart(e, t, n) {
		let r = -1, i = !1, a = !0;
		for (let o = 0, s = e.length; o < s; o++) {
			let s = e[o];
			if (a &&= !s.independent, r > -1 && n < s.start) break;
			let c = s.loaded || s.gap;
			c ? r = -1 : (i || (s.independent || a) && s.fragment === t) && (r = o), i = c && !s.gap;
		}
		let o = e[r];
		return o && o.fragment !== t && this.log(`Need buffer at ${n} but next unloaded part starts at ${o.start} (sn: ${t.sn} -> ${o.fragment.sn})`), r;
	}
	loadedEndOfParts(e, t) {
		let n;
		for (let r = e.length; r--;) {
			if (!(n = e[r]).loaded) return !1;
			if (t > n.start) return !0;
		}
		return !1;
	}
	getInitialLiveFragment(e) {
		let t = e.fragments, n = this.fragPrevious, r = null;
		if (n && (e.hasProgramDateTime && (r = td(t, n.endProgramDateTime, this.config.maxFragLookUpTolerance)) && this.log(`Live playlist, switching playlist, load frag with same PDT: ${n.programDateTime}`), !r)) {
			let i = n.sn + 1;
			if (i >= e.startSN && i <= e.endSN) {
				let a = t[i - e.startSN];
				n.cc === a.cc && (r = a, this.log(`Live playlist, switching playlist, load frag with next SN: ${r.sn}`));
			}
			r || (r = od(e, n.cc, n.end)) && this.log(`Live playlist, switching playlist, load frag with same CC: ${r.sn}`);
		}
		if (!r) {
			let t = this.hls.liveSyncPosition;
			t !== null && (r = this.getFragmentAtPosition(t, this.bitrateTest ? e.fragmentEnd : e.edge, e));
		}
		return r;
	}
	getFragmentAtPosition(e, t, n) {
		let { config: r } = this, { fragPrevious: i } = this, { fragments: a, endSN: o } = n, { fragmentHint: s } = n, { maxFragLookUpTolerance: c } = r, l = n.partList, u = !!(this.loadingParts && l != null && l.length && s), d;
		if (u && !this.bitrateTest && l[l.length - 1].fragment.sn === s.sn && (a = a.concat(s), o = s.sn), i && this.fragmentTracker.getState(i) === mh.NOT_LOADED && (i = null), e < t) {
			var f;
			let n = e < this.lastCurrentTime || e > t - c || (f = this.media) != null && f.paused || this.loadingParts || !this.startFragRequested ? 0 : c;
			d = nd(i, a, e, n);
		} else d = a[a.length - 1];
		if (d) {
			let e = d.sn, t = e - n.startSN, r = this.fragmentTracker.getState(d);
			if ((r === mh.OK || r === mh.PARTIAL && d.gap) && (i = d), hn(d, i) && (!u || l[0].fragment.sn > e || !n.live || !l.some((t) => t.fragment.sn === e && !t.loaded && !t.gap))) {
				let e = a[t + 1];
				d = d.sn < o && this.fragmentTracker.getState(e) !== mh.OK ? e : null;
			}
		}
		return d;
	}
	alignPlaylists(e, t, n) {
		let r = e.fragments.length;
		if (!r) return this.warn("No fragments in live playlist"), 0;
		let i = e.fragmentStart, a = !t, o = e.alignedSliding && R(i);
		if (a || !o && !i) {
			n_(n, e, this);
			let i = e.fragmentStart;
			return this.log(`Live playlist sliding: ${i} start-sn: ${t ? t.startSN : "na"}->${e.startSN} fragments: ${r}`), i;
		}
		return i;
	}
	waitForCdnTuneIn(e) {
		return e.live && e.canBlockReload && e.partTarget && e.tuneInGoal > Math.max(e.partHoldBack, e.partTarget * 3);
	}
	setStartPosition(e, t) {
		let n = this.startPosition;
		n < t && (n = -1);
		let r = this.timelineOffset;
		if (n === -1) {
			let i = this.startTimeOffset !== null, a = i ? this.startTimeOffset : e.startTimeOffset;
			if (a !== null && R(a)) n = t + a, a < 0 && (n += e.edge), n = Math.min(Math.max(t, n), t + e.totalduration), this.log(`Setting startPosition to ${n} for start time offset ${a} found in ${i ? "multivariant" : "media"} playlist`), this.startPosition = n;
			else if (e.live) {
				let e = this.hls.liveSyncPosition;
				n = e || t, this.log(`Setting startPosition to -1 to start at ${e ? "live edge" : "playlist start"} ${n}`), this.startPosition = -1;
			} else this.log("setting startPosition to 0 by default"), this.startPosition = n = 0;
			this.lastCurrentTime = n + r;
		}
		this.nextLoadPosition = n + r;
	}
	getLoadPosition() {
		var e;
		let { media: t } = this, n = 0;
		return (e = this.hls) != null && e.hasEnoughToStart && t && !this.iframesOnly ? n = t.currentTime : this.nextLoadPosition >= 0 && (n = this.nextLoadPosition), n;
	}
	get playhead() {
		var e;
		if ((e = this.hls) != null && e.hasEnoughToStart) {
			let e = this.media?.currentTime;
			return R(e) ? e : this.lastCurrentTime;
		}
		return this.getLoadPosition();
	}
	get iframesOnly() {
		if (this.playlistType !== U.MAIN) return !1;
		let e = this.getLevelDetails();
		return e ? e.iframesOnly : this.levelLastLoaded?.iframes;
	}
	handleFragLoadAborted(e, t) {
		this.transmuxer && e.type === this.playlistType && mn(e) && e.stats.aborted && (this.log(`Fragment ${e.sn}${t ? " part " + t.index : ""} of ${this.playlistLabel()} ${e.level} was aborted`), this.resetFragmentLoading(e));
	}
	resetFragmentLoading(e) {
		this.state !== $.STOPPED && (!this.fragCurrent || !this.fragContextChanged(e) && this.state !== $.FRAG_LOADING_WAITING_RETRY) && (this.state = $.IDLE);
	}
	onFragmentOrKeyLoadError(e, t) {
		if (t.chunkMeta && !t.frag) {
			let e = this.getCurrentContext(t.chunkMeta);
			e && (t.frag = e.frag);
		}
		let { frag: n, part: r } = t;
		if (!n || !this.levels || n.type !== e) return;
		if (this.fragContextChanged(n)) {
			this.warn(`Frag load error must match current frag to retry ${n.relurl} > ${this.fragCurrent?.relurl}`);
			return;
		}
		let i = t.details === B.FRAG_GAP;
		i && this.fragmentTracker.addAsGap(n);
		let a = t.errorAction;
		if (!a) {
			this.state = $.ERROR;
			return;
		}
		let { action: o, flags: s, retryCount: c = 0, retryConfig: l } = a, u = !!l, d = u && o === cd.RetryRequest, f = u && !a.resolved && s & ld.MoveAllAlternatesMatchingHost, p = this.hls.latestLevelDetails, m = p?.live;
		if (!d && f && mn(n) && m && n.sn < p.endSN && !lr(t)) this.resetFragmentErrors(e), r ? r.gap = !0 : this.treatAsGap(n), a.resolved = !0;
		else if ((d || f) && c < l.maxNumRetry) {
			let r = mr(t.response?.code), i = dr(l, c);
			if (this.resetStartWhenNotLoaded(), this.retryDate = self.performance.now() + i, this.state = $.FRAG_LOADING_WAITING_RETRY, a.resolved = !0, r) {
				this.log("Waiting for connection (offline)"), this.retryDate = 1e400, t.reason = "offline";
				return;
			}
			this.warn(`Fragment ${n.sn} of ${e} ${n.level} errored with ${t.details}, retrying loading ${c + 1}/${l.maxNumRetry} in ${i}ms`);
		} else if (l) {
			if (this.resetFragmentErrors(e), c < l.maxNumRetry) !i && o !== cd.RemoveAlternatePermanently && (a.resolved = !0);
			else {
				this.warn(`${t.details} reached or exceeded max retry (${c})`);
				return;
			}
		} else this.state = o === cd.SendAlternateToPenaltyBox ? $.WAITING_LEVEL : $.ERROR;
		this.tickImmediate();
	}
	onSourceBufferError(e, t) {
		var n;
		let { frag: r, part: i, sourceBufferName: a } = t, o = r && ((n = this.levels) == null || (n = n[r.level]) == null ? void 0 : n.details);
		if (t.error.name !== nh || r?.type !== e || !mn(r) || !(o != null && o.live)) return;
		let s = i ? i.index === 0 ? i : null : r, c = s && a ? s.elementaryStreams[a]?.startPTS : void 0;
		if (this.markSourceBufferErrorGap(sm(o, r.sn) || r), c === void 0) return;
		let l = sm(o, r.sn - 1);
		l && this.fragmentTracker.getState(l) !== mh.NOT_LOADED && !Z.isBuffered(this.mediaBuffer || this.media, c - this.config.maxBufferHole) && this.markSourceBufferErrorGap(l);
	}
	markSourceBufferErrorGap(e) {
		this.warn(`Marking fragment ${e.sn} of ${this.playlistLabel()} ${e.level} as a gap after a SourceBuffer error`), this.fragmentTracker.addAsGap(e);
	}
	checkRetryDate() {
		let e = self.performance.now(), t = this.retryDate, n = t === 1e400;
		(!t || e >= t || n && !mr(0)) && (n && this.log("Connection restored (online)"), this.resetStartWhenNotLoaded(), this.state = $.IDLE);
	}
	reduceLengthAndFlushBuffer(e) {
		if (this.state === $.PARSING || this.state === $.PARSED) {
			let t = e.frag, n = e.parent, r = this.getFwdBufferInfo(this.mediaBuffer, n), i = r && r.len > .5;
			i && this.reduceMaxBufferLength(r.len, t?.duration || 10);
			let a = !i;
			return a ? this.warn(`Buffer full error while media.currentTime (${this.playhead}) is not buffered, flush ${n} buffer`) : r.nextStart && t && r.nextStart > t.start && this.flushMainBuffer(r.nextStart, 1e400, n === U.AUDIO ? n : void 0), t && (this.fragmentTracker.removeFragment(t), this.nextLoadPosition = t.start), this.resetLoadingState(), a;
		}
		return !1;
	}
	resetFragmentErrors(e) {
		e === U.AUDIO && (this.fragCurrent = null), this.hls.hasEnoughToStart || (this.startFragRequested = !1), this.state !== $.STOPPED && (this.state = $.IDLE);
	}
	afterBufferFlushed(e, t) {
		if (!e) return;
		let n = Z.getBuffered(e);
		this.fragmentTracker.detectEvictedFragments(t, n, this.playlistType), this.state === $.ENDED && this.resetLoadingState();
	}
	resetLoadingState() {
		this.log("Reset loading state"), this.fragCurrent = null, this.fragPrevious = null, this.state !== $.STOPPED && (this.state = $.IDLE);
	}
	resetStartWhenNotLoaded() {
		if (!this.hls.hasEnoughToStart) {
			this.startFragRequested = !1;
			let e = this.getLevelDetails();
			e != null && e.live ? (this.log("resetting startPosition for live start"), this.startPosition = -1, this.setStartPosition(e, e.fragmentStart), this.resetLoadingState()) : this.nextLoadPosition = this.startPosition;
		}
	}
	resetWhenMissingContext(e) {
		this.log(`Loading context changed while buffering sn ${e.sn} of ${this.playlistLabel()} ${e.level === -1 ? "<removed>" : e.level}. This chunk will not be buffered.`), this.removeUnbufferedFrags(), this.resetStartWhenNotLoaded(), this.resetLoadingState();
	}
	removeUnbufferedFrags(e = 0) {
		this.fragmentTracker.removeFragmentsInRange(e, 1e400, this.playlistType, !1, !0);
	}
	updateLevelTiming(e, t, n, r) {
		let i = n.details;
		if (!i) this.warn("level.details undefined");
		else {
			if (this.log(`update level timing ${e.type} sn: ${e.sn}${t ? " part: " + t.index : ""} of ${this.fragInfo(e, !1, t)}`), !Object.keys(e.elementaryStreams).reduce((a, o) => {
				let s = e.elementaryStreams[o];
				if (s) {
					let c = s.endPTS - s.startPTS;
					if (c <= 0) return this.warn(`Could not parse fragment ${e.sn} ${o} duration reliably (${c})`), a || !1;
					let l = 0;
					return r.partial ? t && r.part === 0 && (l = t.start - s.startPTS, e.startPTS = e.maxStartPTS = s.startPTS, e.startDTS = s.startDTS, e.start !== 0 && e.setStart(s.startPTS), gp(i, e, l)) : l = hp(i, e, s.startPTS, s.endPTS, s.startDTS, s.endDTS, this.iframesOnly, this), this.hls.trigger(V.LEVEL_PTS_UPDATED, {
						details: i,
						level: n,
						drift: l,
						type: o,
						frag: e,
						part: t,
						start: s.startPTS,
						end: s.endPTS
					}), !0;
				}
				return a;
			}, !1)) {
				let r = this.transmuxer?.error === null, i = this.transmuxer?.error != null, a = (this.levels?.length ?? 0) > 1;
				if ((n.fragmentError === 0 || r && (n.fragmentError < 2 || e.endList) || i && a) && this.treatAsGap(e, n), r) {
					let r = /* @__PURE__ */ Error(`Found no media in ${this.playlistLabel()} ${e.level} ${t ? `part: ${t.index} of ` : ""}sn: ${e.sn} at playlist time: ${e.start}. Resetting transmuxer to fallback to playlist timing`);
					if (this.warn(r.message), this.hls.trigger(V.ERROR, {
						type: z.MEDIA_ERROR,
						details: B.FRAG_PARSING_ERROR,
						fatal: !1,
						error: r,
						frag: e,
						reason: `Found no media in msn ${e.sn} of ${this.playlistLabel()} "${n.url}"`
					}), !this.hls) return;
					this.resetTransmuxer();
				}
			}
			this.state = $.PARSED, this.log(`Parsed ${e.type} sn: ${e.sn}${t ? " part: " + t.index : ""} of ${this.fragInfo(e, !1, t)}`), this.hls.trigger(V.FRAG_PARSED, {
				frag: e,
				part: t,
				chunkMeta: r
			});
		}
	}
	playlistLabel() {
		return `${this.playlistType} playlist`;
	}
	fragInfo(e, t = !0, n) {
		return `${e.type} playlist ${e.level} (${n ? "part" : "frag"}:[${(t && !n ? e.startPTS : (n || e).start) ?? NaN}-${(t && !n ? e.endPTS : (n || e).end) ?? NaN}]${n && e.type === "main" ? "INDEPENDENT=" + (n.independent ? "YES" : "NO") : ""})`;
	}
	treatAsGap(e, t) {
		t && t.fragmentError++, this.fragmentTracker.addAsGap(e);
	}
	resetTransmuxer() {
		var e;
		(e = this.transmuxer) == null || e.reset();
	}
	isFragmentNearlyDownloaded(e) {
		let t = e.loader?.stats;
		if (!t || t.total <= 0) return !1;
		let n = t.loading.first > 0, r = (t.total - t.loaded) * 8 / (this.hls.bandwidthEstimate || this.hls.config.abrEwmaDefaultEstimate);
		return n && r <= .15;
	}
	recoverWorkerError(e) {
		e.event === "demuxerWorker" && (this.fragmentTracker.removeAllFragments(), this.transmuxer &&= (this.transmuxer.destroy(), null), this.resetStartWhenNotLoaded(), this.resetLoadingState());
	}
	set state(e) {
		let t = this._state;
		t !== e && (this._state = e, this.log(`${t}->${e}`));
	}
	get state() {
		return this._state;
	}
	calculateOptimalSwitchPoint(e, t) {
		let n = 0, { hls: r, media: i, config: a, levels: o, playlistType: s } = this, c = this.getLevelDetails();
		if (i && !i.paused && o) {
			let t = s === U.AUDIO ? li.estimatedAudioBitrate(e.audioCodec, 128e3) : e.maxBitrate, i = 1 + r.ttfbEstimate / 1e3, o = r.bandwidthEstimate * a.abrBandWidthUpFactor;
			n = i + t * (c && (this.loadingParts ? c.partTarget : c.averagetargetduration) || this.fragCurrent?.duration || 6) / o, e.details || (n += i);
		}
		let l = this.playhead, u = !(c != null && c.live) || t.end - l > n * 1.5;
		return {
			fetchdelay: n,
			okToFlushForwardBuffer: u
		};
	}
	scheduleTrackSwitch(e, t, n) {
		let { media: r, playlistType: i } = this;
		if (!r || !e) return;
		let a = n ? this.getBufferedFrag(this.playhead + t) : null;
		if (a) {
			let e = this.followingBufferedFrag(a);
			if (e) {
				this.abortCurrentFrag();
				let t = e.maxStartPTS ? e.maxStartPTS : e.start, n = e.duration, r = Math.max(a.end, t + Math.min(Math.max(n - this.config.maxFragLookUpTolerance, n * (this.couldBacktrack ? .5 : .125)), n * (this.couldBacktrack ? .75 : .25)));
				if ((this.getLevelDetails()?.fragmentStart || 0) > r) return;
				let o = i === U.MAIN ? null : "audio";
				this.flushMainBuffer(r, 1e400, o), this.cleanupBackBuffer();
			}
		}
	}
	cleanupBackBuffer() {
		let { media: e, playlistType: t } = this;
		if (!e) return;
		let n = this.getAppendedFrag(this.playhead);
		if (n && n.start > 1) {
			let e = t === U.AUDIO;
			this.flushMainBuffer(0, n.start - +!e, e ? "audio" : null);
		}
	}
	getBufferedFrag(e) {
		return this.fragmentTracker.getBufferedFrag(e, this.playlistType);
	}
	followingBufferedFrag(e) {
		return e ? this.getBufferedFrag(e.end + .5) : null;
	}
	abortCurrentFrag() {
		var e;
		let t = this.fragCurrent;
		switch (this.fragCurrent = null, t && (t.abortRequests(), this.fragmentTracker.removeFragment(t)), this.state) {
			case $.KEY_LOADING:
			case $.FRAG_LOADING:
			case $.FRAG_LOADING_WAITING_RETRY:
			case $.PARSING:
			case $.PARSED: this.state = $.IDLE;
		}
		this.nextLoadPosition = (e = this.hls) != null && e.hasEnoughToStart ? this.playhead : this.lastCurrentTime;
	}
	checkFragPlaying() {
		let e = this.media, t = null;
		if (e && e.readyState > 1 && e.seeking === !1) {
			let n = e.currentTime;
			if (Z.isBuffered(e, n) ? t = this.getAppendedFrag(n) : Z.isBuffered(e, n + .1) && (t = this.getAppendedFrag(n + .1)), t && (this.backtrackFragment = void 0, !hn(t, this.fragPlaying))) return this.fragPlaying = t, !0;
		}
		return !1;
	}
	getBufferOutput() {
		return null;
	}
	nextLevelSwitch() {
		let { levels: e, media: t, hls: n, config: r, playlistType: i } = this;
		if (t != null && t.readyState && e && n && r) {
			let t = this.getBufferOutput(), r = this.getFwdBufferInfo(t, i);
			if (!r) return;
			let a = e[i === U.AUDIO ? n.nextAudioTrack : n.nextLoadLevel], { fetchdelay: o, okToFlushForwardBuffer: s } = this.calculateOptimalSwitchPoint(a, r);
			this.scheduleTrackSwitch(r, o, s);
		}
		this.tickImmediate();
	}
}, o_ = class e {
	constructor(e) {
		this.hls = null, this.autoLevelCapping = void 0, this.media = void 0, this.restrictedLevels = void 0, this.timer = void 0, this.observer = void 0, this.clientRect = void 0, this.streamController = void 0, this.hls = e, this.autoLevelCapping = 1e400, this.media = null, this.restrictedLevels = [], this.clientRect = null, this.registerListeners();
	}
	setStreamController(e) {
		this.streamController = e;
	}
	destroy() {
		this.hls && this.unregisterListener(), (this.timer || this.observer) && this.stopCapping(), this.media = this.clientRect = this.hls = null, this.streamController = void 0;
	}
	registerListeners() {
		let { hls: e } = this;
		e && (e.on(V.FPS_DROP_LEVEL_CAPPING, this.onFpsDropLevelCapping, this), e.on(V.MEDIA_ATTACHING, this.onMediaAttaching, this), e.on(V.MANIFEST_PARSED, this.onManifestParsed, this), e.on(V.LEVELS_UPDATED, this.onLevelsUpdated, this), e.on(V.BUFFER_CODECS, this.onBufferCodecs, this), e.on(V.MEDIA_DETACHING, this.onMediaDetaching, this));
	}
	unregisterListener() {
		let { hls: e } = this;
		e && (e.off(V.FPS_DROP_LEVEL_CAPPING, this.onFpsDropLevelCapping, this), e.off(V.MEDIA_ATTACHING, this.onMediaAttaching, this), e.off(V.MANIFEST_PARSED, this.onManifestParsed, this), e.off(V.LEVELS_UPDATED, this.onLevelsUpdated, this), e.off(V.BUFFER_CODECS, this.onBufferCodecs, this), e.off(V.MEDIA_DETACHING, this.onMediaDetaching, this));
	}
	onFpsDropLevelCapping(e, t) {
		if (!this.hls) return;
		let n = this.hls.levels[t.droppedLevel];
		this.isLevelAllowed(n) && this.restrictedLevels.push({
			bitrate: n.bitrate,
			height: n.height,
			width: n.width
		});
	}
	onMediaAttaching(e, t) {
		let n = t.media;
		this.clientRect = null, this.hls && (n instanceof HTMLVideoElement ? (this.media = n, this.hls.config.capLevelToPlayerSize && this.observe()) : this.media = null, (this.timer || this.observer) && this.hls.levels.length > 1 && this.detectPlayerSize());
	}
	onManifestParsed(e, t) {
		this.restrictedLevels = [], t.video && this.startCapping(), this.onLevelsUpdated();
	}
	onLevelsUpdated() {
		if (this.hls) {
			if ((this.timer || this.observer) && (R(this.autoLevelCapping) || this.clientRect)) this.detectPlayerSize();
			else if (this.observer === void 0 && this.timer === void 0) {
				let e = this.hls.levels;
				e.length > 1 && e.some((e) => !!e.videoCodec) && this.startCapping();
			}
		}
	}
	onBufferCodecs(e, t) {
		t.video && this.startCapping();
	}
	onMediaDetaching() {
		this.stopCapping(), this.media = null;
	}
	detectPlayerSize() {
		if (this.media) {
			if (this.mediaHeight <= 0 || this.mediaWidth <= 0 || !this.hls) {
				this.clientRect = null;
				return;
			}
			let e = this.hls.levels;
			if (e.length > 1) {
				let t = this.hls, n = this.getMaxLevel(e.length - 1);
				n !== this.autoLevelCapping && t.logger.log(`Setting autoLevelCapping to ${n}: ${e[n].height}p@${e[n].bitrate} for media ${this.mediaWidth}x${this.mediaHeight}`), t.autoLevelCapping = n, t.autoLevelEnabled && t.autoLevelCapping > this.autoLevelCapping && this.streamController && this.streamController.nextLevelSwitch(), this.autoLevelCapping = t.autoLevelCapping;
			} else e.length === 1 && this.stopCapping();
		}
	}
	getMaxLevel(t) {
		if (!this.hls) return -1;
		let n = this.hls.levels;
		if (!n.length) return -1;
		let r = n.filter((e, n) => this.isLevelAllowed(e) && n <= t);
		return this.observer || (this.clientRect = null), e.getMaxLevelByMediaSize(r, this.mediaWidth, this.mediaHeight);
	}
	observe() {
		let e = self.ResizeObserver;
		e && (this.observer = new e((e) => {
			let t = e[0]?.contentRect;
			t && (this.clientRect = t, this.detectPlayerSize());
		})), this.observer && this.media && this.observer.observe(this.media);
	}
	startCapping() {
		var e;
		this.timer || this.observer || !((e = this.hls) != null && e.config.capLevelToPlayerSize) || (self.clearInterval(this.timer), this.timer = void 0, this.autoLevelCapping = 1e400, this.observe(), this.observer || (this.timer = self.setInterval(this.detectPlayerSize.bind(this), 1e3)), this.detectPlayerSize());
	}
	stopCapping() {
		this.restrictedLevels = [], this.autoLevelCapping = 1e400, this.timer &&= (self.clearInterval(this.timer), void 0), this.observer &&= (this.observer.disconnect(), void 0);
	}
	getDimensions() {
		if (this.clientRect) return this.clientRect;
		let e = this.media, t = {
			width: 0,
			height: 0
		};
		if (e) {
			let n = e.getBoundingClientRect();
			t.width = n.width, t.height = n.height, !t.width && !t.height && (t.width = n.right - n.left || e.width || 0, t.height = n.bottom - n.top || e.height || 0);
		}
		return this.clientRect = t, t;
	}
	get mediaWidth() {
		return this.getDimensions().width * this.contentScaleFactor;
	}
	get mediaHeight() {
		return this.getDimensions().height * this.contentScaleFactor;
	}
	get contentScaleFactor() {
		let e = 1;
		if (!this.hls) return e;
		let { ignoreDevicePixelRatio: t, maxDevicePixelRatio: n } = this.hls.config;
		if (!t) try {
			e = self.devicePixelRatio;
		} catch {}
		return Math.min(e, n);
	}
	isLevelAllowed(e) {
		return !this.restrictedLevels.some((t) => e.bitrate === t.bitrate && e.width === t.width && e.height === t.height);
	}
	static getMaxLevelByMediaSize(e, t, n) {
		if (!(e != null && e.length)) return -1;
		let r = (e, t) => !t || e.width !== t.width || e.height !== t.height, i = e.length - 1, a = Math.max(t, n);
		for (let t = 0; t < e.length; t += 1) {
			let n = e[t];
			if ((n.width >= a || n.height >= a) && r(n, e[t + 1])) {
				i = t;
				break;
			}
		}
		return i;
	}
}, s_ = 3e5, c_ = class extends ei {
	constructor(e) {
		super("content-steering", e.logger), this.hls = void 0, this.loader = null, this.uri = null, this.pathwayId = ".", this._pathwayPriority = null, this.timeToLoad = 300, this.reloadTimer = -1, this.updated = 0, this.started = !1, this.enabled = !0, this.levels = null, this.audioTracks = null, this.subtitleTracks = null, this.penalizedPathways = {}, this.hls = e, this.registerListeners();
	}
	registerListeners() {
		let e = this.hls;
		e.on(V.MANIFEST_LOADING, this.onManifestLoading, this), e.on(V.MANIFEST_LOADED, this.onManifestLoaded, this), e.on(V.MANIFEST_PARSED, this.onManifestParsed, this), e.on(V.ERROR, this.onError, this);
	}
	unregisterListeners() {
		let e = this.hls;
		e && (e.off(V.MANIFEST_LOADING, this.onManifestLoading, this), e.off(V.MANIFEST_LOADED, this.onManifestLoaded, this), e.off(V.MANIFEST_PARSED, this.onManifestParsed, this), e.off(V.ERROR, this.onError, this));
	}
	pathways() {
		return (this.levels || []).reduce((e, t) => (e.indexOf(t.pathwayId) === -1 && e.push(t.pathwayId), e), []);
	}
	get pathwayPriority() {
		return this._pathwayPriority;
	}
	set pathwayPriority(e) {
		this.updatePathwayPriority(e);
	}
	startLoad() {
		if (this.started = !0, this.clearTimeout(), this.enabled && this.uri) {
			if (this.updated) {
				let e = this.timeToLoad * 1e3 - (performance.now() - this.updated);
				if (e > 0) {
					this.scheduleRefresh(this.uri, e);
					return;
				}
			}
			this.loadSteeringManifest(this.uri);
		}
	}
	stopLoad() {
		this.started = !1, this.loader &&= (this.loader.destroy(), null), this.clearTimeout();
	}
	clearTimeout() {
		this.reloadTimer !== -1 && (self.clearTimeout(this.reloadTimer), this.reloadTimer = -1);
	}
	destroy() {
		this.unregisterListeners(), this.stopLoad(), this.hls = null, this.levels = this.audioTracks = this.subtitleTracks = null;
	}
	removeLevel(e) {
		let t = this.levels;
		t && (this.levels = t.filter((t) => t !== e));
	}
	onManifestLoading() {
		this.stopLoad(), this.enabled = !0, this.timeToLoad = 300, this.updated = 0, this.uri = null, this.pathwayId = ".", this.levels = this.audioTracks = this.subtitleTracks = null;
	}
	onManifestLoaded(e, t) {
		let { contentSteering: n } = t;
		n !== null && (this.pathwayId = n.pathwayId, this.uri = n.uri, this.started && this.startLoad());
	}
	onManifestParsed(e, t) {
		this.audioTracks = t.audioTracks, this.subtitleTracks = t.subtitleTracks;
	}
	onError(e, t) {
		let { errorAction: n } = t;
		if (n?.action === cd.SendAlternateToPenaltyBox && n.flags & ld.MoveAllAlternatesMatchingHost) {
			let e = this.levels, r = this._pathwayPriority, i = this.pathwayId;
			if (t.context) {
				let { groupId: n, pathwayId: r, type: a } = t.context;
				n && e ? i = this.getPathwayForGroupId(n, a, i) : r && (i = r);
			}
			i in this.penalizedPathways || (this.penalizedPathways[i] = performance.now()), !r && e && (r = this.pathways()), r && r.length > 1 && (this.updatePathwayPriority(r), n.resolved = this.pathwayId !== i, !n.resolved && (t.details !== B.BUFFER_APPEND_ERROR || t.fatal) && this.warn(`Could not resolve ${t.details} ("${t.error.message}") with content-steering for Pathway: ${i} levels: ${e && e.length} priorities: ${du(r)} penalized: ${du(this.penalizedPathways)}`));
		}
	}
	filterParsedLevels(e) {
		this.levels = e;
		let t = this.getLevelsForPathway(this.pathwayId);
		if (t.length === 0) {
			let n = e[0].pathwayId;
			this.log(`No levels found in Pathway ${this.pathwayId}. Setting initial Pathway to "${n}"`), t = this.getLevelsForPathway(n), this.pathwayId = n;
		}
		return t.length !== e.length && this.log(`Found ${t.length}/${e.length} levels in Pathway "${this.pathwayId}"`), t;
	}
	getLevelsForPathway(e) {
		return this.levels === null ? [] : this.levels.filter((t) => e === t.pathwayId);
	}
	updatePathwayPriority(e) {
		this._pathwayPriority = e;
		let t, n = this.penalizedPathways, r = performance.now();
		Object.keys(n).forEach((e) => {
			r - n[e] > s_ && delete n[e];
		});
		for (let r = 0; r < e.length; r++) {
			let i = e[r];
			if (i in n) continue;
			if (i === this.pathwayId) return;
			let a = this.hls.nextLoadLevel, o = this.hls.levels[a];
			if ((t = this.getLevelsForPathway(i)).length > 0) {
				this.log(`Setting Pathway to "${i}"`), this.pathwayId = i, um(t), this.hls.trigger(V.LEVELS_UPDATED, { levels: t });
				let e = this.hls.levels[a];
				o && e && this.levels && (e.attrs["STABLE-VARIANT-ID"] !== o.attrs["STABLE-VARIANT-ID"] && e.bitrate !== o.bitrate && this.log(`Unstable Pathways change from bitrate ${o.bitrate} to ${e.bitrate}`), this.hls.nextLoadLevel = a);
				break;
			}
		}
	}
	getPathwayForGroupId(e, t, n) {
		let r = this.getLevelsForPathway(n).concat(this.levels || []);
		for (let n = 0; n < r.length; n++) if (t === H.AUDIO_TRACK && r[n].hasAudioGroup(e) || t === H.SUBTITLE_TRACK && r[n].hasSubtitleGroup(e)) return r[n].pathwayId;
		return n;
	}
	clonePathways(e) {
		let t = this.levels;
		if (!t) return;
		let n = {}, r = {};
		e.forEach((e) => {
			let { ID: i, "BASE-ID": a, "URI-REPLACEMENT": o } = e;
			if (t.some((e) => e.pathwayId === i)) return;
			let s = this.getLevelsForPathway(a).map((e) => {
				let t = new X(e.attrs);
				t["PATHWAY-ID"] = i;
				let a = t.AUDIO && `${t.AUDIO}_clone_${i}`, s = t.SUBTITLES && `${t.SUBTITLES}_clone_${i}`;
				a && (n[t.AUDIO] = a, t.AUDIO = a), s && (r[t.SUBTITLES] = s, t.SUBTITLES = s);
				let c = u_(e.uri, t["STABLE-VARIANT-ID"], "PER-VARIANT-URIS", o), l = new ou({
					attrs: t,
					audioCodec: e.audioCodec,
					bitrate: e.bitrate,
					height: e.height,
					name: e.name,
					url: c,
					videoCodec: e.videoCodec,
					width: e.width
				});
				if (e.audioGroups) for (let t = 1; t < e.audioGroups.length; t++) l.addGroupId("audio", `${e.audioGroups[t]}_clone_${i}`);
				if (e.subtitleGroups) for (let t = 1; t < e.subtitleGroups.length; t++) l.addGroupId("text", `${e.subtitleGroups[t]}_clone_${i}`);
				return l;
			});
			t.push(...s), l_(this.audioTracks, n, o, i), l_(this.subtitleTracks, r, o, i);
		});
	}
	loadSteeringManifest(e) {
		let t = this.hls.config, n = t.loader;
		this.loader && this.loader.destroy(), this.loader = new n(t);
		let r;
		try {
			r = new self.URL(e);
		} catch {
			this.enabled = !1, this.log(`Failed to parse Steering Manifest URI: ${e}`);
			return;
		}
		if (r.protocol !== "data:") {
			let e = (this.hls.bandwidthEstimate || t.abrEwmaDefaultEstimate) | 0;
			gl(r, "_HLS_pathway", this.pathwayId), gl(r, "_HLS_throughput", "" + e);
		}
		let i = {
			type: H.STEERING_MANIFEST,
			responseType: "json",
			url: r.href
		}, a = t.steeringManifestLoadPolicy.default, o = a.errorRetry || a.timeoutRetry || {}, s = {
			loadPolicy: a,
			timeout: a.maxLoadTimeMs,
			maxRetry: o.maxNumRetry || 0,
			retryDelay: o.retryDelayMs || 0,
			maxRetryDelay: o.maxRetryDelayMs || 0
		};
		this.log(`Requesting steering manifest: ${r}`), this.loader.load(i, s, {
			onSuccess: (e, t, n, i) => {
				this.log(`Loaded steering manifest: "${r}"`);
				let a = e.data;
				if (a?.VERSION !== 1) {
					this.log(`Steering VERSION ${a.VERSION} not supported!`);
					return;
				}
				this.updated = performance.now(), this.timeToLoad = a.TTL;
				let { "RELOAD-URI": o, "PATHWAY-CLONES": s, "PATHWAY-PRIORITY": c } = a;
				if (o) try {
					this.uri = new self.URL(o, r).href;
				} catch {
					this.enabled = !1, this.log(`Failed to parse Steering Manifest RELOAD-URI: ${o}`);
					return;
				}
				this.scheduleRefresh(this.uri || n.url), s && this.clonePathways(s);
				let l = {
					steeringManifest: a,
					url: r.toString()
				};
				this.hls.trigger(V.STEERING_MANIFEST_LOADED, l), c && this.updatePathwayPriority(c);
			},
			onError: (e, t, n, r) => {
				if (this.log(`Error loading steering manifest: ${e.code} ${e.text} (${t.url})`), this.stopLoad(), e.code === 410) {
					this.enabled = !1, this.log(`Steering manifest ${t.url} no longer available`);
					return;
				}
				let i = this.timeToLoad * 1e3;
				if (e.code === 429) {
					let e = this.loader;
					if (typeof e?.getResponseHeader == "function") {
						let t = e.getResponseHeader("Retry-After");
						t && (i = parseFloat(t) * 1e3);
					}
					this.log(`Steering manifest ${t.url} rate limited`);
				} else this.scheduleRefresh(this.uri || t.url, i);
			},
			onTimeout: (e, t, n) => {
				this.log(`Timeout loading steering manifest (${t.url})`), this.scheduleRefresh(this.uri || t.url);
			}
		});
	}
	scheduleRefresh(e, t = this.timeToLoad * 1e3) {
		this.clearTimeout(), this.reloadTimer = self.setTimeout(() => {
			let t = this.hls?.media;
			t && !t.ended ? this.loadSteeringManifest(e) : this.scheduleRefresh(e, this.timeToLoad * 1e3);
		}, t);
	}
};
function l_(e, t, n, r) {
	e && Object.keys(t).forEach((i) => {
		let a = e.filter((e) => e.groupId === i).map((e) => {
			let a = G({}, e);
			return a.details = void 0, a.attrs = new X(a.attrs), a.url = a.attrs.URI = u_(e.url, e.attrs["STABLE-RENDITION-ID"], "PER-RENDITION-URIS", n), a.groupId = a.attrs["GROUP-ID"] = t[i], a.attrs["PATHWAY-ID"] = r, a;
		});
		e.push(...a);
	});
}
function u_(e, t, n, r) {
	if (t) {
		let { [n]: e } = r;
		if (e) {
			let n = e[t];
			if (n) return n;
		}
	}
	let { HOST: i, PARAMS: a } = r, o = new self.URL(e);
	return i && (o.hostname = i), a && Object.keys(a).sort().forEach((e) => {
		e && gl(o, e, a[e]);
	}), o.href;
}
var d_ = class {
	constructor(e) {
		this.hls = void 0, this.isVideoPlaybackQualityAvailable = !1, this.timer = void 0, this.media = null, this.lastTime = void 0, this.lastDroppedFrames = 0, this.lastDecodedFrames = 0, this.streamController = void 0, this.hls = e, this.registerListeners();
	}
	setStreamController(e) {
		this.streamController = e;
	}
	registerListeners() {
		this.hls.on(V.MEDIA_ATTACHING, this.onMediaAttaching, this), this.hls.on(V.MEDIA_DETACHING, this.onMediaDetaching, this);
	}
	unregisterListeners() {
		this.hls.off(V.MEDIA_ATTACHING, this.onMediaAttaching, this), this.hls.off(V.MEDIA_DETACHING, this.onMediaDetaching, this);
	}
	destroy() {
		this.timer && clearInterval(this.timer), this.unregisterListeners(), this.isVideoPlaybackQualityAvailable = !1, this.media = null;
	}
	onMediaAttaching(e, t) {
		let n = this.hls.config;
		if (n.capLevelOnFPSDrop) {
			let e = t.media instanceof self.HTMLVideoElement ? t.media : null;
			this.media = e, e && typeof e.getVideoPlaybackQuality == "function" && (this.isVideoPlaybackQualityAvailable = !0), self.clearInterval(this.timer), this.timer = self.setInterval(this.checkFPSInterval.bind(this), n.fpsDroppedMonitoringPeriod);
		}
	}
	onMediaDetaching() {
		this.media = null;
	}
	checkFPS(e, t, n) {
		let r = performance.now();
		if (t) {
			if (this.lastTime) {
				let e = r - this.lastTime, i = n - this.lastDroppedFrames, a = t - this.lastDecodedFrames, o = 1e3 * i / e, s = this.hls;
				if (s.trigger(V.FPS_DROP, {
					currentDropped: i,
					currentDecoded: a,
					totalDroppedFrames: n
				}), o > 0 && i > s.config.fpsDroppedMonitoringThreshold * a) {
					let e = s.currentLevel;
					s.logger.warn("drop FPS ratio greater than max allowed value for currentLevel: " + e), e > 0 && (s.autoLevelCapping === -1 || s.autoLevelCapping >= e) && (--e, s.trigger(V.FPS_DROP_LEVEL_CAPPING, {
						level: e,
						droppedLevel: s.currentLevel
					}), s.autoLevelCapping = e, this.streamController.nextLevelSwitch());
				}
			}
			this.lastTime = r, this.lastDroppedFrames = n, this.lastDecodedFrames = t;
		}
	}
	checkFPSInterval() {
		let e = this.media;
		if (e) {
			if (this.isVideoPlaybackQualityAvailable) {
				let t = e.getVideoPlaybackQuality();
				this.checkFPS(e, t.totalVideoFrames, t.droppedVideoFrames);
			} else this.checkFPS(e, e.webkitDecodedFrameCount, e.webkitDroppedFrameCount);
		}
	}
}, f_ = { exports: {} }, p_, m_ = /*@__PURE__*/ cn((p_ || (p_ = 1, (function(e) {
	var t = Object.prototype.hasOwnProperty, n = "~";
	function r() {}
	Object.create && (r.prototype = Object.create(null), new r().__proto__ || (n = !1));
	function i(e, t, n) {
		this.fn = e, this.context = t, this.once = n || !1;
	}
	function a(e, t, r, a, o) {
		if (typeof r != "function") throw TypeError("The listener must be a function");
		var s = new i(r, a || e, o), c = n ? n + t : t;
		return e._events[c] ? e._events[c].fn ? e._events[c] = [e._events[c], s] : e._events[c].push(s) : (e._events[c] = s, e._eventsCount++), e;
	}
	function o(e, t) {
		--e._eventsCount === 0 ? e._events = new r() : delete e._events[t];
	}
	function s() {
		this._events = new r(), this._eventsCount = 0;
	}
	s.prototype.eventNames = function() {
		var e = [], r, i;
		if (this._eventsCount === 0) return e;
		for (i in r = this._events) t.call(r, i) && e.push(n ? i.slice(1) : i);
		return Object.getOwnPropertySymbols ? e.concat(Object.getOwnPropertySymbols(r)) : e;
	}, s.prototype.listeners = function(e) {
		var t = n ? n + e : e, r = this._events[t];
		if (!r) return [];
		if (r.fn) return [r.fn];
		for (var i = 0, a = r.length, o = Array(a); i < a; i++) o[i] = r[i].fn;
		return o;
	}, s.prototype.listenerCount = function(e) {
		var t = n ? n + e : e, r = this._events[t];
		return r ? r.fn ? 1 : r.length : 0;
	}, s.prototype.emit = function(e, t, r, i, a, o) {
		var s = n ? n + e : e;
		if (!this._events[s]) return !1;
		var c = this._events[s], l = arguments.length, u, d;
		if (c.fn) {
			switch (c.once && this.removeListener(e, c.fn, void 0, !0), l) {
				case 1: return c.fn.call(c.context), !0;
				case 2: return c.fn.call(c.context, t), !0;
				case 3: return c.fn.call(c.context, t, r), !0;
				case 4: return c.fn.call(c.context, t, r, i), !0;
				case 5: return c.fn.call(c.context, t, r, i, a), !0;
				case 6: return c.fn.call(c.context, t, r, i, a, o), !0;
			}
			for (d = 1, u = Array(l - 1); d < l; d++) u[d - 1] = arguments[d];
			c.fn.apply(c.context, u);
		} else {
			var f = c.length, p;
			for (d = 0; d < f; d++) switch (c[d].once && this.removeListener(e, c[d].fn, void 0, !0), l) {
				case 1:
					c[d].fn.call(c[d].context);
					break;
				case 2:
					c[d].fn.call(c[d].context, t);
					break;
				case 3:
					c[d].fn.call(c[d].context, t, r);
					break;
				case 4:
					c[d].fn.call(c[d].context, t, r, i);
					break;
				default:
					if (!u) for (p = 1, u = Array(l - 1); p < l; p++) u[p - 1] = arguments[p];
					c[d].fn.apply(c[d].context, u);
			}
		}
		return !0;
	}, s.prototype.on = function(e, t, n) {
		return a(this, e, t, n, !1);
	}, s.prototype.once = function(e, t, n) {
		return a(this, e, t, n, !0);
	}, s.prototype.removeListener = function(e, t, r, i) {
		var a = n ? n + e : e;
		if (!this._events[a]) return this;
		if (!t) return o(this, a), this;
		var s = this._events[a];
		if (s.fn) s.fn !== t || i && !s.once || r && s.context !== r || o(this, a);
		else {
			for (var c = 0, l = [], u = s.length; c < u; c++) (s[c].fn !== t || i && !s[c].once || r && s[c].context !== r) && l.push(s[c]);
			l.length ? this._events[a] = l.length === 1 ? l[0] : l : o(this, a);
		}
		return this;
	}, s.prototype.removeAllListeners = function(e) {
		var t;
		return e ? (t = n ? n + e : e, this._events[t] && o(this, t)) : (this._events = new r(), this._eventsCount = 0), this;
	}, s.prototype.off = s.prototype.removeListener, s.prototype.addListener = s.prototype.on, s.prefixed = n, s.EventEmitter = s, e.exports = s;
})(f_)), f_.exports)), h_ = 2, g_ = 100, __ = class extends mg {
	constructor(e, t) {
		super("gap-controller", e.logger), this.hls = void 0, this.fragmentTracker = void 0, this.media = null, this.mediaSource = void 0, this.nudgeRetry = 0, this.skipRetry = 0, this.stallReported = !1, this.stalled = null, this.moved = !1, this.seeking = !1, this.buffered = {}, this.lastCurrentTime = void 0, this.ended = 0, this.waiting = 0, this.onMediaPlaying = () => {
			this.ended = 0, this.waiting = 0;
		}, this.onMediaWaiting = () => {
			var e;
			(e = this.media) != null && e.seeking || (this.waiting = self.performance.now(), this.tick());
		}, this.onMediaEnded = () => {
			this.hls && (this.ended = this.media?.currentTime || 1, this.hls.trigger(V.MEDIA_ENDED, { stalled: !1 }));
		}, this.hls = e, this.fragmentTracker = t, this.lastCurrentTime = this.getCurrentTime(), this.registerListeners();
	}
	registerListeners() {
		let { hls: e } = this;
		e && (e.on(V.MEDIA_ATTACHED, this.onMediaAttached, this), e.on(V.MEDIA_DETACHING, this.onMediaDetaching, this), e.on(V.BUFFER_APPENDED, this.onBufferAppended, this));
	}
	unregisterListeners() {
		let { hls: e } = this;
		e && (e.off(V.MEDIA_ATTACHED, this.onMediaAttached, this), e.off(V.MEDIA_DETACHING, this.onMediaDetaching, this), e.off(V.BUFFER_APPENDED, this.onBufferAppended, this));
	}
	destroy() {
		super.destroy(), this.unregisterListeners(), this.media = this.hls = this.fragmentTracker = null, this.mediaSource = void 0;
	}
	onMediaAttached(e, t) {
		this.setInterval(g_), this.skipRetry = this.nudgeRetry = 0, this.mediaSource = t.mediaSource;
		let n = this.media = t.media;
		gm(n, "playing", this.onMediaPlaying), gm(n, "waiting", this.onMediaWaiting), gm(n, "ended", this.onMediaEnded);
	}
	onMediaDetaching(e, t) {
		this.clearInterval();
		let { media: n } = this;
		n && (Q(n, "playing", this.onMediaPlaying), Q(n, "waiting", this.onMediaWaiting), Q(n, "ended", this.onMediaEnded), this.media = null), this.mediaSource = void 0;
	}
	onBufferAppended(e, t) {
		this.buffered = t.timeRanges;
	}
	get hasBuffered() {
		return Object.keys(this.buffered).length > 0;
	}
	getCurrentTime() {
		let e = this.hls?.config.timelineOffset || 0;
		return this.media ? Math.max(this.media.currentTime, e) : e;
	}
	tick() {
		var e;
		if (!((e = this.media) != null && e.readyState) || !this.hasBuffered) return;
		let t = this.getCurrentTime();
		this.media.currentTime < t || (this.poll(t, this.lastCurrentTime), this.lastCurrentTime = t);
	}
	poll(e, t) {
		let n = this.hls?.config;
		if (!n) return;
		let r = this.media;
		if (!r) return;
		let { seeking: i } = r, a = this.seeking && !i, o = !this.seeking && i, s = r.paused && !i || r.ended || r.playbackRate === 0;
		if (this.seeking = i, e !== t) {
			t && (this.ended = 0), this.moved = !0, i || (this.skipRetry = this.nudgeRetry = 0, n.nudgeOnVideoHole && !s && e > t && this.nudgeOnVideoHole(e, t)), this.waiting === 0 && this.stallResolved(e);
			return;
		}
		if (o || a) {
			a && this.stallResolved(e);
			return;
		}
		if (s) {
			this.skipRetry = this.nudgeRetry = 0, this.stallResolved(e), !this.ended && r.ended && this.hls && (this.ended = e || 1, this.hls.trigger(V.MEDIA_ENDED, { stalled: !1 }));
			return;
		}
		if (!Z.getBuffered(r).length) {
			this.skipRetry = this.nudgeRetry = 0;
			return;
		}
		let c = Z.bufferInfo(r, e, 0), l = this.fragmentTracker;
		l && this.hls && r1(c, e, l, this.hls);
		let u = c.nextStart || 0;
		if (i && l && this.hls) {
			let t = e1(this.hls.inFlightFragments, e), n = c.len > h_, r = !u || t || u - e > h_ && !l.getPartialFragment(e);
			if (n || r) return;
			this.moved = !1;
		}
		let d = this.hls?.latestLevelDetails;
		if (!this.moved && this.stalled !== null && l) {
			if (!(c.len > 0) && !u) return;
			let t = Math.max(u, c.start || 0) - e, n = d != null && d.live ? d.targetduration * 2 : h_, i = n1(e, l);
			if (t > 0 && (t <= n || i)) {
				r.paused || this._trySkipBufferHole(i);
				return;
			}
		}
		let f = n.detectStallWithCurrentTimeMs, p = self.performance.now(), m = this.waiting, h = this.stalled;
		if (h === null) {
			if (m > 0 && p - m < f) h = this.stalled = m;
			else {
				this.stalled = p;
				return;
			}
		}
		let g = p - h;
		if (!i && (g >= f || m && this.moved) && this.hls) {
			if (this.mediaSource?.readyState === "ended" && !(d != null && d.live) && Math.abs(e - (d?.edge || 0)) < 1) {
				if (this.ended) return;
				this.ended = e || 1, this.hls.trigger(V.MEDIA_ENDED, { stalled: !0 });
				return;
			}
			if (this._reportStall(c), !this.media || !this.hls) return;
			if (r.currentTime !== e) {
				let t = e;
				e = r.currentTime, this.moved = !0, this.log(`currentTime changed ${t} > ${e}`);
				return;
			}
		}
		let _ = Z.bufferInfo(r, e, n.maxBufferHole);
		this._tryFixBufferStall(_, g, e);
	}
	stallResolved(e) {
		let t = this.stalled;
		if (t && this.hls && (this.stalled = null, this.stallReported)) {
			let n = self.performance.now() - t;
			this.log(`playback not stuck anymore @${e}, after ${Math.round(n)}ms`), this.stallReported = !1, this.waiting = 0, this.hls.trigger(V.STALL_RESOLVED, {});
		}
	}
	nudgeOnVideoHole(e, t) {
		var n;
		let r = this.buffered.video;
		if (this.hls && this.media && this.fragmentTracker && (n = this.buffered.audio) != null && n.length && r && r.length > 1 && e > r.end(0)) {
			let n = Z.bufferedInfo(Z.timeRangesToArray(this.buffered.audio), e, 0);
			if (n.len > 1 && t >= n.start) {
				let n = Z.timeRangesToArray(r), i = Z.bufferedInfo(n, t, 0).bufferedIndex;
				if (i > -1 && i < n.length - 1) {
					let t = Z.bufferedInfo(n, e, 0).bufferedIndex, r = n[i].end, a = n[i + 1].start;
					if ((t === -1 || t > i) && a - r < 1 && e - r < 2) {
						let n = /* @__PURE__ */ Error(`nudging playhead to flush pipeline after video hole. currentTime: ${e} hole: ${r} -> ${a} buffered index: ${t}`);
						this.warn(n.message), this.media.currentTime += 1e-6;
						let i = n1(e, this.fragmentTracker);
						i && "fragment" in i ? i = i.fragment : i ||= void 0;
						let o = Z.bufferInfo(this.media, e, 0);
						this.hls.trigger(V.ERROR, {
							type: z.MEDIA_ERROR,
							details: B.BUFFER_SEEK_OVER_HOLE,
							fatal: !1,
							error: n,
							reason: n.message,
							frag: i,
							buffer: o.len,
							bufferInfo: o
						});
					}
				}
			}
		}
	}
	_tryFixBufferStall(e, t, n) {
		let { fragmentTracker: r, media: i } = this, a = this.hls?.config;
		if (!i || !r || !a) return;
		let o = this.hls?.latestLevelDetails, s = n1(n, r);
		if ((s || o != null && o.live && n < o.fragmentStart) && (this._trySkipBufferHole(s) || !this.media)) return;
		let c = e.buffered, l = this.adjacentTraversal(e, n);
		(c && c.length > 1 && e.len > a.maxBufferHole || e.nextStart && (e.nextStart - n < a.maxBufferHole || l)) && (t > a.highBufferWatchdogPeriod * 1e3 || this.waiting) && (this.warn("Trying to nudge playhead over buffer-hole"), this._tryNudgeBuffer(e));
	}
	adjacentTraversal(e, t) {
		let n = this.fragmentTracker, r = e.nextStart;
		if (n && r) {
			let e = n.getFragAtPos(t, U.MAIN), i = n.getFragAtPos(r, U.MAIN);
			if (e && i) return i.sn - e.sn < 2;
		}
		return !1;
	}
	_reportStall(e) {
		let { hls: t, media: n, stallReported: r, stalled: i } = this;
		if (!r && i !== null && n && t) {
			this.stallReported = !0;
			let r = /* @__PURE__ */ Error(`Playback stalling at @${n.currentTime} due to low buffer (${du(e)})`);
			this.warn(r.message), t.trigger(V.ERROR, {
				type: z.MEDIA_ERROR,
				details: B.BUFFER_STALLED_ERROR,
				fatal: !1,
				error: r,
				buffer: e.len,
				bufferInfo: e,
				stalled: { start: i }
			});
		}
	}
	_trySkipBufferHole(e) {
		let { fragmentTracker: t, media: n, hls: r } = this, i = r?.config;
		if (!n || !t || !i) return 0;
		let a = n.currentTime, o = Z.bufferInfo(n, a, 0);
		r1(o, a, t, r);
		let s = a < o.start ? o.start : o.nextStart;
		if (s) {
			let l = o.len <= i.maxBufferHole, u = o.len > 0 && o.len < 1 && n.readyState < 3, d = s - a;
			if (d > 0 && (l || u)) {
				if (d > i.maxBufferHole) {
					let n = !1;
					if (a === 0) {
						let e = t.getAppendedFrag(0, U.MAIN);
						e && s < e.end && (n = !0);
					}
					if (!n && e) {
						var c;
						if (!((c = r.loadLevelObj) != null && c.details) || e1(r.inFlightFragments, s)) return 0;
						let n = !1, i = e.end;
						for (; i < s;) {
							let e = n1(i, t), r = e ? e.duration : 0;
							if (r > 0) i += r;
							else {
								n = !0;
								break;
							}
						}
						if (n) return 0;
					}
				}
				let { nudgeMaxRetry: l, skipBufferHolePadding: u } = i, f = ++this.skipRetry > l, p = Math.max(s, a) + u;
				if (f && this.skipRetry > l + 1) return p;
				if (f || (this.warn(`skipping hole, adjusting currentTime from ${a} to ${p}`), this.moved = !0, n.currentTime = p), !(e != null && e.gap) || f) {
					let t = /* @__PURE__ */ Error(f ? `Playhead still not moving after seeking over buffer hole from ${a} to ${p} after ${i.nudgeMaxRetry} attempts.` : `fragment loaded with buffer holes, seeking from ${a} to ${p}`), n = {
						type: z.MEDIA_ERROR,
						details: B.BUFFER_SEEK_OVER_HOLE,
						fatal: f,
						error: t,
						reason: t.message,
						buffer: o.len,
						bufferInfo: o
					};
					e && ("fragment" in e ? n.part = e : n.frag = e), r.trigger(V.ERROR, n);
				}
				return p;
			}
		}
		return 0;
	}
	_tryNudgeBuffer(e) {
		let { hls: t, media: n, nudgeRetry: r } = this, i = t?.config;
		if (!n || !i) return 0;
		let a = n.currentTime;
		if (this.nudgeRetry++, r < i.nudgeMaxRetry) {
			let o = a + (r + 1) * i.nudgeOffset, s = /* @__PURE__ */ Error(`Nudging 'currentTime' from ${a} to ${o}`);
			this.warn(s.message), n.currentTime = o, t.trigger(V.ERROR, {
				type: z.MEDIA_ERROR,
				details: B.BUFFER_NUDGE_ON_STALL,
				error: s,
				fatal: !1,
				buffer: e.len,
				bufferInfo: e
			});
		} else if (r === i.nudgeMaxRetry) {
			let n = /* @__PURE__ */ Error(`Playhead still not moving while enough data buffered @${a} after ${i.nudgeMaxRetry} nudges`);
			this.error(n.message), t.trigger(V.ERROR, {
				type: z.MEDIA_ERROR,
				details: B.BUFFER_STALLED_ERROR,
				error: n,
				fatal: !0,
				buffer: e.len,
				bufferInfo: e
			});
		}
	}
};
function e1(e, t) {
	let n = t1(e.main);
	if (n && n.start <= t) return n;
	let r = t1(e.audio);
	return r && r.start <= t ? r : null;
}
function t1(e) {
	if (!e) return null;
	switch (e.state) {
		case $.IDLE:
		case $.STOPPED:
		case $.ENDED:
		case $.ERROR: return null;
	}
	return e.frag;
}
function n1(e, t) {
	return t.getAppendedFrag(e, U.MAIN) || t.getPartialFragment(e);
}
function r1(e, t, n, r) {
	r.latestLevelDetails, n1(t, n), r.config;
}
var i1 = /*#__PURE__*/ function(e) {
	return e.audioId3 = "org.id3", e.dateRange = "com.apple.quicktime.HLS", e.emsg = "https://aomedia.org/emsg/ID3", e.misbklv = "urn:misb:KLV:bin:1910.1", e;
}({});
function a1(e, t, n, r = "", i = "disabled") {
	let a = e.ownerDocument.createElement("track");
	return a.kind = t, a.label = n, r && (a.srclang = r), a.src = "data:,WEBVTT", a.track.mode = i, e.appendChild(a), a;
}
function o1(e, t, n, r) {
	let i = e.mode;
	if (i === "disabled" && (e.mode = "hidden"), e.cues && e.cues.length > 0) {
		let i = c1(e.cues, t, n);
		for (let t = 0; t < i.length; t++) (!r || r(i[t])) && e.removeCue(i[t]);
	}
	i === "disabled" && (e.mode = i);
}
function s1(e, t) {
	if (t <= e[0].startTime) return 0;
	let n = e.length - 1;
	if (t > e[n].endTime) return -1;
	let r = 0, i = n, a;
	for (; r <= i;) if (a = Math.floor((i + r) / 2), t < e[a].startTime) i = a - 1;
	else if (t > e[a].startTime && r < n) r = a + 1;
	else return a;
	return e[r].startTime - t < t - e[i].startTime ? r : i;
}
function c1(e, t, n) {
	let r = [], i = s1(e, t);
	if (i > -1) for (let a = i, o = e.length; a < o; a++) {
		let i = e[a];
		if (i.startTime >= t && i.endTime <= n) r.push(i);
		else if (i.startTime > n) return r;
	}
	return r;
}
var l1 = .25;
function u1() {
	if (typeof self < "u") return self.VTTCue || self.TextTrackCue;
}
function d1(e, t, n, r, i) {
	let a = new e(t, n, "");
	try {
		a.value = r, i && (a.type = i);
	} catch {
		a = new e(t, n, du(i ? ar({ type: i }, r) : r));
	}
	return a;
}
var f1 = (() => {
	let e = u1();
	try {
		e && new e(0, 1e400, "");
	} catch {
		return Number.MAX_VALUE;
	}
	return 1e400;
})(), p1 = class {
	constructor(e) {
		this.hls = void 0, this.id3Track = null, this.media = null, this.dateRangeCuesAppended = {}, this.removeCues = !0, this.assetCue = void 0, this.onEventCueEnter = () => {
			this.hls && this.hls.trigger(V.EVENT_CUE_ENTER, {});
		}, this.hls = e, this._registerListeners();
	}
	destroy() {
		this._unregisterListeners(), this.id3Track = null, this.media = null, this.dateRangeCuesAppended = {}, this.hls = this.onEventCueEnter = null;
	}
	_registerListeners() {
		let { hls: e } = this;
		e && (e.on(V.MEDIA_ATTACHING, this.onMediaAttaching, this), e.on(V.MEDIA_ATTACHED, this.onMediaAttached, this), e.on(V.MEDIA_DETACHING, this.onMediaDetaching, this), e.on(V.MANIFEST_LOADING, this.onManifestLoading, this), e.on(V.FRAG_PARSING_METADATA, this.onFragParsingMetadata, this), e.on(V.BUFFER_FLUSHING, this.onBufferFlushing, this), e.on(V.LEVEL_UPDATED, this.onLevelUpdated, this), e.on(V.LEVEL_PTS_UPDATED, this.onLevelPtsUpdated, this));
	}
	_unregisterListeners() {
		let { hls: e } = this;
		e && (e.off(V.MEDIA_ATTACHING, this.onMediaAttaching, this), e.off(V.MEDIA_ATTACHED, this.onMediaAttached, this), e.off(V.MEDIA_DETACHING, this.onMediaDetaching, this), e.off(V.MANIFEST_LOADING, this.onManifestLoading, this), e.off(V.FRAG_PARSING_METADATA, this.onFragParsingMetadata, this), e.off(V.BUFFER_FLUSHING, this.onBufferFlushing, this), e.off(V.LEVEL_UPDATED, this.onLevelUpdated, this), e.off(V.LEVEL_PTS_UPDATED, this.onLevelPtsUpdated, this));
	}
	onMediaAttaching(e, t) {
		this.media = t.media;
	}
	onMediaAttached() {
		let e = this.hls?.latestLevelDetails;
		e && this.updateDateRangeCues(e);
	}
	onMediaDetaching(e, t) {
		this.media = null, t.transferMedia || (this.id3Track &&= (this.id3Track.remove(), null), this.dateRangeCuesAppended = {});
	}
	onManifestLoading() {
		this.dateRangeCuesAppended = {};
	}
	createTrack(e) {
		return a1(e, "metadata", "id3", "", "hidden");
	}
	onFragParsingMetadata(e, t) {
		if (!this.media || !this.hls) return;
		let { enableEmsgMetadataCues: n, enableID3MetadataCues: r } = this.hls.config;
		if (!n && !r) return;
		let { samples: i } = t;
		this.id3Track ||= this.createTrack(this.media);
		let a = u1();
		if (a) for (let e = 0; e < i.length; e++) {
			let t = i[e].type;
			if (t === i1.emsg && !n || !r) continue;
			let o = to(i[e].data), s = i[e].pts, c = s + i[e].duration;
			c > f1 && (c = f1), c - s <= 0 && (c = s + l1);
			for (let e = 0; e < o.length; e++) {
				let n = o[e];
				if (!no(n)) {
					this.updateId3CueEnds(s, t);
					let e = d1(a, s, c, n, t);
					e && this.id3Track.track.addCue(e);
				}
			}
		}
	}
	updateId3CueEnds(e, t) {
		let n = this.id3Track?.track.cues;
		if (n) for (let r = n.length; r--;) {
			let i = n[r];
			i.type === t && i.startTime < e && i.endTime === f1 && (i.endTime = e);
		}
	}
	onBufferFlushing(e, { startOffset: t, endOffset: n, type: r }) {
		let { id3Track: i, hls: a } = this;
		if (!a) return;
		let { config: { enableEmsgMetadataCues: o, enableID3MetadataCues: s } } = a;
		if (i && (o || s)) {
			let e;
			e = r === "audio" ? (e) => e.type === i1.audioId3 && s : r === "video" ? (e) => e.type === i1.emsg && o : (e) => e.type === i1.audioId3 && s || e.type === i1.emsg && o, o1(i.track, t, n, e);
		}
	}
	onLevelUpdated(e, { details: t }) {
		this.updateDateRangeCues(t, !0);
	}
	onLevelPtsUpdated(e, t) {
		Math.abs(t.drift) > .01 && this.updateDateRangeCues(t.details);
	}
	updateDateRangeCues(e, t) {
		if (!this.hls || !this.media) return;
		let { assetPlayerId: n, timelineOffset: r, enableDateRangeMetadataCues: i, interstitialsController: a } = this.hls.config;
		if (!i) return;
		let o = u1();
		if (!e.hasProgramDateTime) return;
		let { id3Track: s } = this, { dateRanges: c } = e, l = Object.keys(c), u = this.dateRangeCuesAppended;
		if (s && t) {
			var d;
			if ((d = s.track.cues) != null && d.length) {
				let e = Object.keys(u).filter((e) => l.indexOf(e) === -1);
				for (let t = e.length; t--;) {
					let n = e[t], r = u[n]?.cues;
					delete u[n], r && Object.keys(r).forEach((e) => {
						let t = r[e];
						if (t) {
							t.removeEventListener("enter", this.onEventCueEnter);
							try {
								s.track.removeCue(t);
							} catch {}
						}
					});
				}
			} else u = this.dateRangeCuesAppended = {};
		}
		let f = e.fragments[e.fragments.length - 1];
		if (l.length !== 0 && R(f?.programDateTime)) {
			this.id3Track ||= this.createTrack(this.media);
			for (let e = 0; e < l.length; e++) {
				let t = l[e], n = c[t], r = n.startTime, i = u[t], a = i?.cues || {}, s = i?.durationKnown || !1, d = f1, { duration: f, endDate: p } = n;
				if (p && f !== null) d = r + f, s = !0;
				else if (n.endOnNext && !s) {
					let e = l.reduce((e, t) => {
						if (t !== n.id) {
							let r = c[t];
							if (r.class === n.class && r.startDate > n.startDate && (!e || n.startDate < e.startDate)) return r;
						}
						return e;
					}, null);
					e && (d = e.startTime, s = !0);
				}
				let m = Object.keys(n.attr);
				for (let e = 0; e < m.length; e++) {
					let c = m[e];
					if (!_d(c)) continue;
					let l = a[c];
					if (l) s && !(i != null && i.durationKnown) ? l.endTime = d : Math.abs(l.startTime - r) > .01 && (l.startTime = r, l.endTime = d);
					else if (o) {
						let e = n.attr[c];
						ef(c) && (e = oo(e));
						let i = d1(o, r, d, {
							key: c,
							data: e
						}, i1.dateRange);
						i && (i.id = t, this.id3Track.track.addCue(i), a[c] = i);
					}
				}
				u[t] = {
					cues: a,
					dateRange: n,
					durationKnown: s
				};
			}
		}
	}
}, m1 = class {
	constructor(e) {
		this.hls = void 0, this.media = null, this.currentTime = 0, this.stallCount = 0, this._latency = null, this._targetLatencyUpdated = !1, this.onTimeupdate = () => {
			let { media: e } = this, t = this.levelDetails;
			if (!e || !t || !this.hls) return;
			this.currentTime = e.currentTime;
			let n = this.hls.config, r = this.computeLatency();
			if (r === null) return;
			this._latency = r;
			let { lowLatencyMode: i, maxLiveSyncPlaybackRate: a } = n;
			if (!i || a === 1 || !t.live) return;
			let o = this.targetLatency;
			if (o === null) return;
			let s = r - o;
			if (s < Math.min(this.maxLatency, o + t.targetduration) && s > .05 && this.forwardBufferLength > 1) {
				let t = Math.min(2, Math.max(1, a)), n = Math.round(2 / (1 + Math.exp(-.75 * s - this.edgeStalled)) * 20) / 20, r = Math.min(t, Math.max(1, n));
				this.changeMediaPlaybackRate(e, r);
			} else e.playbackRate !== 1 && e.playbackRate !== 0 && this.changeMediaPlaybackRate(e, 1);
		}, this.hls = e, this.registerListeners();
	}
	get levelDetails() {
		return this.hls?.latestLevelDetails || null;
	}
	get latency() {
		return this._latency || 0;
	}
	get maxLatency() {
		let e = this.hls?.config;
		if (!e) return 0;
		if (e.liveMaxLatencyDuration !== void 0) return e.liveMaxLatencyDuration;
		let t = this.levelDetails;
		return t ? e.liveMaxLatencyDurationCount * t.targetduration : 0;
	}
	get targetLatency() {
		let e = this.levelDetails;
		if (e === null || !this.hls) return null;
		let t = this.hls.config, { holdBack: n, partHoldBack: r, targetduration: i } = e, { liveSyncDuration: a, liveSyncDurationCount: o, lowLatencyMode: s } = t, c = this.hls.userConfig, l = s && r || n;
		(this._targetLatencyUpdated || c.liveSyncDuration || c.liveSyncDurationCount || l === 0) && (l = a === void 0 ? o * i : a);
		let u = i;
		return l + Math.min(this.stallCount * t.liveSyncOnStallIncrease, u);
	}
	set targetLatency(e) {
		this.hls && (this.stallCount = 0, this.hls.config.liveSyncDuration = e, this._targetLatencyUpdated = !0);
	}
	get liveSyncPosition() {
		let e = this.estimateLiveEdge(), t = this.targetLatency;
		if (e === null || t === null || !this.hls) return null;
		let n = this.levelDetails;
		if (n === null) return null;
		let r = n.edge, i = e - t - this.edgeStalled, a = r - n.totalduration, o = r - (this.hls.config.lowLatencyMode && n.partTarget || n.targetduration);
		return Math.min(Math.max(a, i), o);
	}
	get drift() {
		let e = this.levelDetails;
		return e === null ? 1 : e.drift;
	}
	get edgeStalled() {
		let e = this.levelDetails;
		if (e === null || !this.hls) return 0;
		let t = (this.hls.config.lowLatencyMode && e.partTarget || e.targetduration) * 3;
		return Math.max(e.age - t, 0);
	}
	get forwardBufferLength() {
		let { media: e } = this, t = this.levelDetails;
		if (!e || !t) return 0;
		let n = e.buffered.length;
		return (n ? e.buffered.end(n - 1) : t.edge) - this.currentTime;
	}
	destroy() {
		this.unregisterListeners(), this.onMediaDetaching(), this.hls = null;
	}
	registerListeners() {
		let { hls: e } = this;
		e && (e.on(V.MEDIA_ATTACHED, this.onMediaAttached, this), e.on(V.MEDIA_DETACHING, this.onMediaDetaching, this), e.on(V.MANIFEST_LOADING, this.onManifestLoading, this), e.on(V.LEVEL_UPDATED, this.onLevelUpdated, this), e.on(V.ERROR, this.onError, this), e.on(V.INTERSTITIAL_ASSET_STARTED, this.onAssetStarted, this));
	}
	unregisterListeners() {
		let { hls: e } = this;
		e && (e.off(V.MEDIA_ATTACHED, this.onMediaAttached, this), e.off(V.MEDIA_DETACHING, this.onMediaDetaching, this), e.off(V.MANIFEST_LOADING, this.onManifestLoading, this), e.off(V.LEVEL_UPDATED, this.onLevelUpdated, this), e.off(V.ERROR, this.onError, this), e.off(V.INTERSTITIAL_ASSET_STARTED, this.onAssetStarted, this));
	}
	onMediaAttached(e, t) {
		this.media = t.media, this.media.addEventListener("timeupdate", this.onTimeupdate);
	}
	onMediaDetaching() {
		this.media &&= (this.media.removeEventListener("timeupdate", this.onTimeupdate), null);
	}
	onManifestLoading() {
		this._latency = null, this.stallCount = 0;
	}
	onLevelUpdated(e, { details: t }) {
		t.advanced && this.onTimeupdate(), !t.live && this.media && this.media.removeEventListener("timeupdate", this.onTimeupdate);
	}
	onAssetStarted(e, t) {
		var n;
		let r = this.hls, i = this.media || t.event.appendInPlace && (r == null || (n = r.interstitialsManager) == null ? void 0 : n.playerQueue.reduce((e, t) => e || t.media, null));
		r && i && i.playbackRate > 1 && i.playbackRate <= r.config.maxLiveSyncPlaybackRate && this.changeMediaPlaybackRate(i, 1);
	}
	onError(e, t) {
		var n;
		t.details === B.BUFFER_STALLED_ERROR && (this.stallCount++, this.hls && (n = this.levelDetails) != null && n.live && this.hls.logger.warn("[latency-controller]: Stall detected, adjusting target latency"));
	}
	changeMediaPlaybackRate(e, t) {
		var n;
		e.playbackRate !== t && ((n = this.hls) == null || n.logger.debug(`[latency-controller]: latency=${this.latency.toFixed(3)}, targetLatency=${this.targetLatency?.toFixed(3)}, forwardBufferLength=${this.forwardBufferLength.toFixed(3)}: adjusting playback rate from ${e.playbackRate} to ${t}`), e.playbackRate = t);
	}
	estimateLiveEdge() {
		let e = this.levelDetails;
		return e === null ? null : e.edge + e.age;
	}
	computeLatency() {
		let e = this.estimateLiveEdge();
		return e === null ? null : e - this.currentTime;
	}
}, h1 = "1.7.5", g1 = {};
function _1() {
	return typeof __HLS_WORKER_BUNDLE__ == "function";
}
function e0() {
	let e = g1[h1];
	if (e) return e.clientCount++, e;
	let t = new self.Blob([`var exports={};var module={exports:exports};function define(f){f()};define.amd=true;(${__HLS_WORKER_BUNDLE__.toString()})(true);`], { type: "text/javascript" }), n = self.URL.createObjectURL(t), r = {
		worker: new self.Worker(n),
		objectURL: n,
		clientCount: 1
	};
	return g1[h1] = r, r;
}
function t0(e) {
	let t = g1[e];
	if (t) return t.clientCount++, t;
	let n = new self.URL(e, self.location.href).href, r = {
		worker: new self.Worker(n),
		scriptURL: n,
		clientCount: 1
	};
	return g1[e] = r, r;
}
function n0(e) {
	let t = g1[e || h1];
	if (t && t.clientCount-- === 1) {
		let { worker: n, objectURL: r } = t;
		delete g1[e || h1], r && self.URL.revokeObjectURL(r), n.terminate();
	}
}
function r0(e, t, n, r) {
	let i = [
		96e3,
		88200,
		64e3,
		48e3,
		44100,
		32e3,
		24e3,
		22050,
		16e3,
		12e3,
		11025,
		8e3,
		7350
	], a = t[n + 2], o = a >> 2 & 15;
	if (o > 12) {
		let t = /* @__PURE__ */ Error(`invalid ADTS sampling index:${o}`);
		e.emit(V.ERROR, V.ERROR, {
			type: z.MEDIA_ERROR,
			details: B.FRAG_PARSING_ERROR,
			fatal: !0,
			error: t,
			reason: t.message
		});
		return;
	}
	let s = (a >> 6 & 3) + 1, c = t[n + 3] >> 6 & 3 | (a & 1) << 2, l = i[o], u = o;
	(s === 5 || s === 29) && (u -= 3);
	let d, f = (u & 14) >> 1, p = (u & 1) << 7 | c << 3, m = 0;
	if (s === 1 && o >= 6) {
		m = 5;
		let e = o - 3;
		d = [
			m << 3 | f,
			p | (e & 14) >> 1,
			(e & 1) << 7 | 8,
			0
		];
	} else d = [s << 3 | f, p];
	let h = "mp4a.40." + (m || s);
	return K.log(`manifest codec:${r}, parsed codec:${h}, channels:${c}, rate:${l} (ADTS object type:${s} sampling index:${o} esds config:[${d.join(",")}])`), {
		config: d,
		samplerate: l,
		channelCount: c,
		codec: h,
		parsedCodec: h,
		manifestCodec: r
	};
}
function i0(e, t) {
	return e[t] === 255 && (e[t + 1] & 246) == 240;
}
function a0(e, t) {
	return e[t + 1] & 1 ? 7 : 9;
}
function o0(e, t) {
	return (e[t + 3] & 3) << 11 | e[t + 4] << 3 | (e[t + 5] & 224) >>> 5;
}
function s0(e, t) {
	return t + 1 < e.length && i0(e, t);
}
function c0(e, t) {
	return function(e, t) {
		return t + 5 < e.length;
	}(e, t) && i0(e, t) && o0(e, t) <= e.length - t;
}
function l0(e, t) {
	if (s0(e, t)) {
		let n = a0(e, t);
		if (t + n >= e.length) return !1;
		let r = o0(e, t);
		if (r <= n) return !1;
		let i = t + r;
		return i === e.length || s0(e, i);
	}
	return !1;
}
function u0(e, t, n, r, i) {
	if (!e.samplerate) {
		let a = r0(t, n, r, i);
		if (!a) return;
		G(e, a);
	}
}
function d0(e) {
	return 9216e4 / e;
}
function f0(e, t) {
	let n = a0(e, t);
	if (t + n <= e.length) {
		let r = o0(e, t) - n;
		if (r > 0) return {
			headerLength: n,
			frameLength: r
		};
	}
}
function p0(e, t, n, r, i) {
	let a = r + i * d0(e.samplerate), o = f0(t, n), s;
	if (o) {
		let { frameLength: r, headerLength: i } = o, c = i + r, l = Math.max(0, n + c - t.length);
		l ? (s = new Uint8Array(c - i)).set(t.subarray(n + i, t.length), 0) : s = t.subarray(n + i, n + c);
		let u = {
			unit: s,
			pts: a
		};
		return l || e.samples.push(u), {
			sample: u,
			length: c,
			missing: l
		};
	}
	let c = t.length - n;
	return (s = new Uint8Array(c)).set(t.subarray(n, t.length), 0), {
		sample: {
			unit: s,
			pts: a
		},
		length: c,
		missing: -1
	};
}
function m0(e = "", t = 9e4) {
	return {
		type: e,
		id: -1,
		pid: -1,
		inputTimeScale: t,
		sequenceNumber: -1,
		samples: [],
		dropped: 0
	};
}
var h0 = class {
	constructor() {
		this._audioTrack = void 0, this._id3Track = void 0, this.frameIndex = 0, this.cachedData = null, this.basePTS = null, this.initPTS = null, this.lastPTS = null;
	}
	resetInitSegment(e, t, n, r) {
		this._id3Track = {
			type: "id3",
			id: 3,
			pid: -1,
			inputTimeScale: 9e4,
			sequenceNumber: 0,
			samples: [],
			dropped: 0
		};
	}
	resetTimeStamp(e) {
		this.initPTS = e, this.resetContiguity();
	}
	resetContiguity() {
		this.basePTS = null, this.lastPTS = null, this.frameIndex = 0;
	}
	canParse(e, t) {
		return !1;
	}
	appendFrame(e, t, n) {}
	demux(e, t) {
		this.cachedData &&= (e = tc(this.cachedData, e), null);
		let n = sa(e, 0), r = n ? n.length : 0, i, a = this._audioTrack, o = this._id3Track, s = n ? io(n) : void 0, c = e.length;
		for ((this.basePTS === null || this.frameIndex === 0 && R(s)) && (this.basePTS = g0(s, t, this.initPTS), this.lastPTS = this.basePTS), this.lastPTS === null && (this.lastPTS = this.basePTS), n && n.length > 0 && o.samples.push({
			pts: this.lastPTS,
			dts: this.lastPTS,
			data: n,
			type: i1.audioId3,
			duration: 1e400
		}); r < c;) {
			if (this.canParse(e, r)) {
				let t = this.appendFrame(a, e, r);
				t ? (this.frameIndex++, this.lastPTS = t.sample.pts, i = r += t.length) : r = c;
			} else aa(e, r) ? (n = sa(e, r), o.samples.push({
				pts: this.lastPTS,
				dts: this.lastPTS,
				data: n,
				type: i1.audioId3,
				duration: 1e400
			}), i = r += n.length) : r++;
			if (r === c && i !== c) {
				let t = e.slice(i);
				this.cachedData = this.cachedData ? tc(this.cachedData, t) : t;
			}
		}
		return {
			audioTrack: a,
			videoTrack: m0(),
			id3Track: o,
			textTrack: m0()
		};
	}
	demuxSampleAes(e, t, n) {
		return Promise.reject(/* @__PURE__ */ Error(`[${this}] This demuxer does not support Sample-AES decryption`));
	}
	flush(e) {
		let t = this.cachedData;
		return t && (this.cachedData = null, this.demux(t, 0)), {
			audioTrack: this._audioTrack,
			videoTrack: m0(),
			id3Track: this._id3Track,
			textTrack: m0()
		};
	}
	destroy() {
		this.cachedData = null, this._audioTrack = this._id3Track = void 0;
	}
}, g0 = (e, t, n) => {
	if (R(e)) return e * 90;
	let r = n ? n.baseTime * 9e4 / n.timescale : 0;
	return t * 9e4 + r;
}, _0 = [
	32,
	64,
	96,
	128,
	160,
	192,
	224,
	256,
	288,
	320,
	352,
	384,
	416,
	448,
	32,
	48,
	56,
	64,
	80,
	96,
	112,
	128,
	160,
	192,
	224,
	256,
	320,
	384,
	32,
	40,
	48,
	56,
	64,
	80,
	96,
	112,
	128,
	160,
	192,
	224,
	256,
	320,
	32,
	48,
	56,
	64,
	80,
	96,
	112,
	128,
	144,
	160,
	176,
	192,
	224,
	256,
	8,
	16,
	24,
	32,
	40,
	48,
	56,
	64,
	80,
	96,
	112,
	128,
	144,
	160
], ev = [
	44100,
	48e3,
	32e3,
	22050,
	24e3,
	16e3,
	11025,
	12e3,
	8e3
], tv = [
	[
		0,
		72,
		144,
		12
	],
	[
		0,
		0,
		0,
		0
	],
	[
		0,
		72,
		144,
		12
	],
	[
		0,
		144,
		144,
		12
	]
], nv = [
	0,
	1,
	1,
	4
];
function rv(e, t, n, r, i) {
	if (n + 24 > t.length) return;
	let a = iv(t, n);
	if (a && n + a.frameLength <= t.length) {
		let o = r + i * (a.samplesPerFrame * 9e4 / a.sampleRate), s = {
			unit: t.subarray(n, n + a.frameLength),
			pts: o,
			dts: o
		};
		return e.config = [], e.channelCount = a.channelCount, e.samplerate = a.sampleRate, e.samples.push(s), {
			sample: s,
			length: a.frameLength,
			missing: 0
		};
	}
}
function iv(e, t) {
	let n = e[t + 1] >> 3 & 3, r = e[t + 1] >> 1 & 3, i = e[t + 2] >> 4 & 15, a = e[t + 2] >> 2 & 3;
	if (n !== 1 && i !== 0 && i !== 15 && a !== 3) {
		let o = e[t + 2] >> 1 & 1, s = e[t + 3] >> 6, c = _0[(n === 3 ? 3 - r : r === 3 ? 3 : 4) * 14 + i - 1] * 1e3, l = ev[(n === 3 ? 0 : n === 2 ? 1 : 2) * 3 + a], u = s === 3 ? 1 : 2, d = tv[n][r], f = nv[r], p = d * 8 * f, m = Math.floor(d * c / l + o) * f, h = mc();
		return h && h <= 87 && r === 2 && c >= 224e3 && s === 0 && (e[t + 3] = e[t + 3] | 128), {
			sampleRate: l,
			channelCount: u,
			frameLength: m,
			samplesPerFrame: p
		};
	}
}
function av(e, t) {
	return e[t] === 255 && (e[t + 1] & 224) == 224 && !!(e[t + 1] & 6);
}
function ov(e, t) {
	return t + 1 < e.length && av(e, t);
}
function sv(e, t) {
	return av(e, t) && 4 <= e.length - t;
}
function cv(e, t) {
	if (t + 1 < e.length && av(e, t)) {
		let n = iv(e, t), r = 4;
		n != null && n.frameLength && (r = n.frameLength);
		let i = t + r;
		return i === e.length || ov(e, i);
	}
	return !1;
}
var lv = class {
	constructor(e, t, n) {
		this.keyData = void 0, this.decrypter = void 0, this.keyData = n, this.decrypter = new sg(t, !0);
	}
	decryptBuffer(e) {
		return this.decrypter.decrypt(e, this.keyData.key.buffer, this.keyData.iv.buffer, sf.cbc, {
			start: 0,
			end: e.byteLength
		});
	}
	decryptAacSample(e, t, n) {
		let r = e[t].unit;
		if (r.length <= 16) return;
		let i = r.subarray(16, r.length - r.length % 16), a = i.buffer.slice(i.byteOffset, i.byteOffset + i.length);
		this.decryptBuffer(a).then((i) => {
			let a = new Uint8Array(i);
			r.set(a, 16), this.decrypter.isSync() || this.decryptAacSamples(e, t + 1, n);
		}).catch(n);
	}
	decryptAacSamples(e, t, n) {
		for (;; t++) {
			if (t >= e.length) {
				n();
				return;
			}
			if (!(e[t].unit.length < 32) && (this.decryptAacSample(e, t, n), !this.decrypter.isSync())) return;
		}
	}
	getAvcEncryptedData(e) {
		let t = Math.floor((e.length - 48) / 160) * 16 + 16, n = new Int8Array(t), r = 0;
		for (let t = 32; t < e.length - 16; t += 160, r += 16) n.set(e.subarray(t, t + 16), r);
		return n;
	}
	getAvcDecryptedUnit(e, t) {
		let n = new Uint8Array(t), r = 0;
		for (let t = 32; t < e.length - 16; t += 160, r += 16) e.set(n.subarray(r, r + 16), t);
		return e;
	}
	decryptAvcSample(e, t, n, r, i) {
		let a = oc(i.data), o = this.getAvcEncryptedData(a);
		this.decryptBuffer(o.buffer).then((o) => {
			i.data = this.getAvcDecryptedUnit(a, o), this.decrypter.isSync() || this.decryptAvcSamples(e, t, n + 1, r);
		}).catch(r);
	}
	decryptAvcSamples(e, t, n, r) {
		if (e instanceof Uint8Array) throw Error("Cannot decrypt samples of type Uint8Array");
		for (;; t++, n = 0) {
			if (t >= e.length) {
				r();
				return;
			}
			let i = e[t].units;
			for (; !(n >= i.length); n++) {
				let a = i[n];
				if (!(a.data.length <= 48 || a.type !== 1 && a.type !== 5) && (this.decryptAvcSample(e, t, n, r, a), !this.decrypter.isSync())) return;
			}
		}
	}
}, uv = class extends h0 {
	constructor(e, t) {
		super(), this.observer = void 0, this.config = void 0, this.sampleAes = null, this.observer = e, this.config = t;
	}
	resetInitSegment(e, t, n, r) {
		super.resetInitSegment(e, t, n, r), this._audioTrack = {
			container: "audio/adts",
			type: "audio",
			id: 2,
			pid: -1,
			sequenceNumber: 0,
			segmentCodec: "aac",
			samples: [],
			manifestCodec: t,
			duration: r,
			inputTimeScale: 9e4,
			dropped: 0
		};
	}
	static probe(e, t) {
		if (!e) return !1;
		let n = sa(e, 0)?.length || 0;
		if (cv(e, n)) return !1;
		for (let r = e.length; n < r; n++) if (l0(e, n)) return t.log("ADTS sync word found !"), !0;
		return !1;
	}
	canParse(e, t) {
		return c0(e, t);
	}
	appendFrame(e, t, n) {
		u0(e, this.observer, t, n, e.manifestCodec);
		let r = p0(e, t, n, this.basePTS, this.frameIndex);
		if (r?.missing === 0) return r;
	}
	demuxSampleAes(e, t, n) {
		let r = this.demux(e, n), i = this.sampleAes = new lv(this.observer, this.config, t);
		return new Promise((e) => {
			i.decryptAacSamples(r.audioTrack.samples, 0, () => {
				e(r);
			});
		});
	}
}, dv = (e, t) => {
	let n = 0, r = 5;
	t += r;
	let i = /* @__PURE__ */ new Uint32Array(1), a = /* @__PURE__ */ new Uint32Array(1), o = /* @__PURE__ */ new Uint8Array(1);
	for (; r > 0;) {
		o[0] = e[t];
		let s = Math.min(r, 8), c = 8 - s;
		a[0] = 0xff000000 >>> 24 + c << c, i[0] = (o[0] & a[0]) >> c, n = n ? n << s | i[0] : i[0], t += 1, r -= s;
	}
	return n;
}, fv = class extends h0 {
	resetInitSegment(e, t, n, r) {
		super.resetInitSegment(e, t, n, r), this._audioTrack = {
			container: "audio/mpeg",
			type: "audio",
			id: 2,
			pid: -1,
			sequenceNumber: 0,
			segmentCodec: "mp3",
			samples: [],
			manifestCodec: t,
			duration: r,
			inputTimeScale: 9e4,
			dropped: 0
		};
	}
	static probe(e) {
		if (!e) return !1;
		let t = sa(e, 0), n = t?.length || 0;
		if (t && e[n] === 11 && e[n + 1] === 119 && io(t) !== void 0 && dv(e, n) <= 16) return !1;
		for (let t = e.length; n < t; n++) if (cv(e, n)) return K.log("MPEG Audio sync word found !"), !0;
		return !1;
	}
	canParse(e, t) {
		return sv(e, t);
	}
	appendFrame(e, t, n) {
		if (this.basePTS !== null) return rv(e, t, n, this.basePTS, this.frameIndex);
	}
}, pv = /\/emsg[-/]ID3/i, mv = class {
	constructor(e, t, n, r = K) {
		this.remainderData = null, this.timeOffset = 0, this.config = void 0, this.videoTrack = void 0, this.audioTrack = void 0, this.id3Track = void 0, this.txtTrack = void 0, this.initData = void 0, this.logger = void 0, this.config = t, this.logger = r;
	}
	resetTimeStamp() {}
	resetInitSegment(e, t, n, r) {
		let i = this.videoTrack = m0("video", 1), a = this.audioTrack = m0("audio", 1), o = this.txtTrack = m0("text", 1);
		if (this.id3Track = m0("id3", 1), this.initData = void 0, this.timeOffset = 0, !(e != null && e.byteLength)) return;
		let s = this.initData = ts(e);
		if (s.video) {
			let { id: e, timescale: t, codec: n, supplemental: r } = s.video;
			i.id = e, i.timescale = o.timescale = t, i.codec = n, i.supplemental = r;
		}
		if (s.audio) {
			let { id: e, timescale: t, codec: n } = s.audio;
			a.id = e, a.timescale = t, a.codec = n;
		}
		o.id = lo.text, i.sampleDuration = 0, i.duration = a.duration = r;
	}
	resetContiguity() {
		this.remainderData = null;
	}
	static probe(e) {
		return go(e, "moof");
	}
	demux(e, t, n) {
		this.timeOffset = t;
		let r = e, i = this.videoTrack, a = this.txtTrack;
		if (this.config.progressive) {
			this.remainderData && (r = tc(this.remainderData, e));
			let t = ec(r);
			this.remainderData = t.remainder, i.samples = t.valid || /* @__PURE__ */ new Uint8Array();
		} else i.samples = r;
		let o = this.extractID3Track(i, t), s = this.parseFragment(i, a, t, n);
		return {
			videoTrack: i,
			audioTrack: this.audioTrack,
			id3Track: o,
			textTrack: this.txtTrack,
			initData: this.initData,
			sampleData: s
		};
	}
	flush(e, t) {
		let n = this.timeOffset, r = this.videoTrack, i = this.txtTrack;
		r.samples = this.remainderData || /* @__PURE__ */ new Uint8Array(), this.remainderData = null;
		let a = this.extractID3Track(r, this.timeOffset), o = this.parseFragment(r, i, n, t);
		return {
			videoTrack: r,
			audioTrack: m0(),
			id3Track: a,
			textTrack: m0(),
			initData: this.initData,
			sampleData: o
		};
	}
	parseFragment(e, t, n, r) {
		let i = this.initData;
		if (i && r) {
			let { samples: r, sampleData: a } = gs(n, e, i, this.logger, !1);
			return t.samples = r, a;
		}
		t.samples = nc(n, e);
	}
	extractID3Track(e, t) {
		let n = this.id3Track;
		if (e.samples.length) {
			let r = Y(e.samples, ["emsg"]);
			r && r.forEach((e) => {
				let r = sc(e);
				if (pv.test(r.schemeIdUri)) {
					let e = hv(r, t), i = r.eventDuration === 0xffffffff ? 1e400 : r.eventDuration / r.timeScale;
					i <= .001 && (i = 1e400);
					let a = r.payload;
					n.samples.push({
						data: a,
						len: a.byteLength,
						dts: e,
						pts: e,
						type: i1.emsg,
						duration: i
					});
				} else if (this.config.enableEmsgKLVMetadata) {
					let e = this.config.emsgKLVSchemaUri || i1.misbklv;
					if (r.schemeIdUri.startsWith(e)) {
						let e = hv(r, t);
						n.samples.push({
							data: r.payload,
							len: r.payload.byteLength,
							dts: e,
							pts: e,
							type: i1.misbklv,
							duration: 1e400
						});
					}
				}
			});
		}
		return n;
	}
	demuxSampleAes(e, t, n) {
		return Promise.reject(/* @__PURE__ */ Error("The MP4 demuxer does not support SAMPLE-AES decryption"));
	}
	destroy() {
		this.config = null, this.remainderData = null, this.videoTrack = this.audioTrack = this.id3Track = this.txtTrack = void 0, this.initData = void 0;
	}
};
function hv(e, t) {
	return R(e.presentationTime) ? e.presentationTime / e.timeScale : t + e.presentationTimeDelta / e.timeScale;
}
var gv = 1, _v = 2, ey = 3, ty = -1, ny = class {
	constructor() {
		this.VideoSample = null;
	}
	createVideoSample(e, t, n) {
		return {
			key: e,
			frame: !1,
			pts: t,
			dts: n,
			units: [],
			length: 0
		};
	}
	getLastNalUnit(e) {
		var t;
		let n = this.VideoSample, r;
		if (n && n.units.length !== 0 || (n = e[e.length - 1]), (t = n) != null && t.units) {
			let e = n.units;
			r = e[e.length - 1];
		}
		return r;
	}
	pushAccessUnit(e, t) {
		if (e.units.length && e.frame) {
			if (e.pts === void 0) {
				let n = t.samples, r = n.length;
				if (r) {
					let t = n[r - 1];
					e.pts = t.pts, e.dts = t.dts;
				} else {
					t.dropped++;
					return;
				}
			}
			t.samples.push(e);
		}
	}
	parseNALu(e, t, n) {
		let r = t.byteLength;
		if (r === 0) return [];
		let i = e.naluState || 0, a = i === ty ? 0 : i, o = [], s = 0, c = 0, l = -1, u = 0;
		for (i === ty && (l = 0, u = this.getNALuType(t, 0), c = 1); c < r;) {
			let n = t.indexOf(gv, c);
			if (n === -1) break;
			c = n + 1;
			let i = n;
			for (; i > 0 && t[i - 1] === 0;) i--;
			let d = n - i + (i === 0 ? a : 0);
			if (d < _v) continue;
			let f = Math.min(d, ey), p = Math.min(n - i, f), m = f - p;
			if (i = n - p, l >= 0) o.push({
				data: t.subarray(l, i),
				type: u
			});
			else {
				let n = this.getLastNalUnit(e.samples);
				n && (i > 0 ? n.data = tc(n.data, t.subarray(0, i)) : m > 0 && (n.data = n.data.subarray(0, n.data.byteLength - m)), n.state = 0);
			}
			if (c < r) l = c, u = this.getNALuType(t, c);
			else {
				s = ty, l = -1;
				break;
			}
		}
		if (s !== ty) {
			let e = r;
			for (; e > 0 && t[e - 1] === 0;) e--;
			s = r - e + (e === 0 ? a : 0);
		}
		if (l >= 0) o.push({
			data: t.subarray(l),
			type: u,
			state: s
		});
		else if (o.length === 0 && s !== ty) {
			let n = this.getLastNalUnit(e.samples);
			n && (n.data = tc(n.data, t), n.state = s);
		}
		return e.naluState = s, o;
	}
}, ry = class {
	constructor(e) {
		this.data = void 0, this.bytesAvailable = void 0, this.word = void 0, this.bitsAvailable = void 0, this.data = e, this.bytesAvailable = e.byteLength, this.word = 0, this.bitsAvailable = 0;
	}
	loadWord() {
		let e = this.data, t = this.bytesAvailable, n = e.byteLength - t, r = /* @__PURE__ */ new Uint8Array(4), i = Math.min(4, t);
		if (i === 0) throw Error("no bytes available");
		r.set(e.subarray(n, n + i)), this.word = new DataView(r.buffer).getUint32(0), this.bitsAvailable = i * 8, this.bytesAvailable -= i;
	}
	skipBits(e) {
		let t;
		e = Math.min(e, this.bytesAvailable * 8 + this.bitsAvailable), this.bitsAvailable > e ? (this.word <<= e, this.bitsAvailable -= e) : (e -= this.bitsAvailable, t = e >> 3, e -= t << 3, this.bytesAvailable -= t, this.loadWord(), this.word <<= e, this.bitsAvailable -= e);
	}
	readBits(e) {
		let t = Math.min(this.bitsAvailable, e), n = this.word >>> 32 - t;
		if (e > 32 && K.error("Cannot read more than 32 bits at a time"), this.bitsAvailable -= t, this.bitsAvailable > 0) this.word <<= t;
		else if (this.bytesAvailable > 0) this.loadWord();
		else throw Error("no bits available");
		return (t = e - t) > 0 && this.bitsAvailable ? n << t | this.readBits(t) : n;
	}
	skipLZ() {
		let e = 0;
		for (; e < this.bitsAvailable; ++e) if (this.word & 0x80000000 >>> e) return this.word <<= e, this.bitsAvailable -= e, e;
		return this.loadWord(), e + this.skipLZ();
	}
	skipUEG() {
		this.skipBits(1 + this.skipLZ());
	}
	skipEG() {
		this.skipBits(1 + this.skipLZ());
	}
	readUEG() {
		let e = this.skipLZ();
		return this.readBits(e + 1) - 1;
	}
	readEG() {
		let e = this.readUEG();
		return 1 & e ? 1 + e >>> 1 : -1 * (e >>> 1);
	}
	readBoolean() {
		return this.readBits(1) === 1;
	}
	readUByte() {
		return this.readBits(8);
	}
}, iy = class extends ny {
	parsePES(e, t, n, r, i) {
		let a = i.iframe, o = this.parseNALu(e, n.data, r), s = this.VideoSample, c, l = !1;
		n.data = null, s && o.length && !e.audFound && (this.pushAccessUnit(s, e), s = this.VideoSample = this.createVideoSample(!1, n.pts, n.dts)), o.forEach((r) => {
			var i, o;
			switch (r.type) {
				case 1: {
					if (a) break;
					let t = !1;
					c = !0;
					let i = r.data;
					if (l && i.length > 4) {
						let e = this.readSliceType(i);
						(e === 2 || e === 4 || e === 7 || e === 9) && (t = !0);
					}
					if (t) {
						var u;
						(u = s) != null && u.frame && !s.key && (this.pushAccessUnit(s, e), s = this.VideoSample = null);
					}
					s ||= this.VideoSample = this.createVideoSample(!0, n.pts, n.dts), s.frame = !0, s.key = t;
					break;
				}
				case 5:
					c = !0, (i = s) != null && i.frame && !s.key && (this.pushAccessUnit(s, e), s = this.VideoSample = null), s ||= this.VideoSample = this.createVideoSample(!0, n.pts, n.dts), s.key = !0, s.frame = !0;
					break;
				case 6:
					if (a) break;
					c = !0, ac(r.data, 1, n.pts, t.samples);
					break;
				case 7: {
					c = !0, l = !0;
					let t = r.data, n = this.readSPS(t);
					if (!e.sps || e.width !== n.width || e.height !== n.height || e.pixelRatio?.[0] !== n.pixelRatio[0] || e.pixelRatio?.[1] !== n.pixelRatio[1]) {
						e.width = n.width, e.height = n.height, e.pixelRatio = n.pixelRatio, e.sps = [t];
						let r = t.subarray(1, 4), i = "avc1.";
						for (let e = 0; e < 3; e++) {
							let t = r[e].toString(16);
							t.length < 2 && (t = "0" + t), i += t;
						}
						e.codec = i;
					}
					break;
				}
				case 8:
					c = !0, e.pps = [r.data];
					break;
				case 9:
					c = !0, e.audFound = !0, (o = s) != null && o.frame && (this.pushAccessUnit(s, e), s = null), s ||= this.VideoSample = this.createVideoSample(!1, n.pts, n.dts);
					break;
				case 12:
					c = !0;
					break;
				default: c = !1;
			}
			s && c && s.units.push(r);
		}), r && s && (this.pushAccessUnit(s, e), this.VideoSample = null);
	}
	getNALuType(e, t) {
		return e[t] & 31;
	}
	readSliceType(e) {
		let t = new ry(e);
		return t.readUByte(), t.readUEG(), t.readUEG();
	}
	skipScalingList(e, t) {
		let n = 8, r = 8, i;
		for (let a = 0; a < e; a++) r !== 0 && (i = t.readEG(), r = (n + i + 256) % 256), n = r === 0 ? n : r;
	}
	readSPS(e) {
		let t = new ry(e), n = 0, r = 0, i = 0, a = 0, o, s, c, l = t.readUByte.bind(t), u = t.readBits.bind(t), d = t.readUEG.bind(t), f = t.readBoolean.bind(t), p = t.skipBits.bind(t), m = t.skipEG.bind(t), h = t.skipUEG.bind(t), g = this.skipScalingList.bind(this);
		l();
		let _ = l();
		if (u(5), p(3), l(), h(), _ === 100 || _ === 110 || _ === 122 || _ === 244 || _ === 44 || _ === 83 || _ === 86 || _ === 118 || _ === 128) {
			let e = d();
			if (e === 3 && p(1), h(), h(), p(1), f()) for (s = e === 3 ? 12 : 8, c = 0; c < s; c++) f() && g(c < 6 ? 16 : 64, t);
		}
		h();
		let v = d();
		if (v === 0) d();
		else if (v === 1) for (p(1), m(), m(), o = d(), c = 0; c < o; c++) m();
		h(), p(1);
		let y = d(), b = d(), x = u(1);
		x === 0 && p(1), p(1), f() && (n = d(), r = d(), i = d(), a = d());
		let S = [1, 1];
		if (f() && f()) switch (l()) {
			case 1:
				S = [1, 1];
				break;
			case 2:
				S = [12, 11];
				break;
			case 3:
				S = [10, 11];
				break;
			case 4:
				S = [16, 11];
				break;
			case 5:
				S = [40, 33];
				break;
			case 6:
				S = [24, 11];
				break;
			case 7:
				S = [20, 11];
				break;
			case 8:
				S = [32, 11];
				break;
			case 9:
				S = [80, 33];
				break;
			case 10:
				S = [18, 11];
				break;
			case 11:
				S = [15, 11];
				break;
			case 12:
				S = [64, 33];
				break;
			case 13:
				S = [160, 99];
				break;
			case 14:
				S = [4, 3];
				break;
			case 15:
				S = [3, 2];
				break;
			case 16:
				S = [2, 1];
				break;
			case 255: S = [l() << 8 | l(), l() << 8 | l()];
		}
		return {
			width: Math.ceil((y + 1) * 16 - n * 2 - r * 2),
			height: (2 - x) * (b + 1) * 16 - (x ? 2 : 4) * (i + a),
			pixelRatio: S
		};
	}
}, ay = 188, oy = class e {
	constructor(e, t, n, r) {
		this.logger = void 0, this.observer = void 0, this.config = void 0, this.typeSupported = void 0, this.sampleAes = null, this.pmtParsed = !1, this.audioCodec = void 0, this.videoCodec = void 0, this._pmtId = -1, this._videoTrack = void 0, this._audioTrack = void 0, this._id3Track = void 0, this._txtTrack = void 0, this._klvPid = -1, this.aacOverFlow = null, this.remainderData = null, this.videoParser = void 0, this.videoIntegrityChecker = null, this.observer = e, this.config = t, this.typeSupported = n, this.logger = r, this.videoParser = null;
	}
	static probe(t, n) {
		let r = e.syncOffset(t);
		return r > 0 && n.warn(`MPEG2-TS detected but first sync word found @ offset ${r}`), r !== -1;
	}
	static syncOffset(e) {
		let t = e.length, n = Math.min(940, t - ay) + 1, r = 0;
		for (; r < n;) {
			let i = !1, a = -1, o = 0;
			for (let s = r; s < t; s += ay) if (e[s] === 71 && (t - s === ay || e[s + ay] === 71)) {
				if (o++, a === -1 && (a = s) !== 0 && (n = Math.min(a + 18612, e.length - ay) + 1), (i ||= sy(e, s) === 0) && o > 1 && (a === 0 && o > 2 || s + ay > n)) return a;
			} else if (o) return -1;
			else break;
			r++;
		}
		return -1;
	}
	static createTrack(e, t) {
		return {
			container: e === "video" || e === "audio" ? "video/mp2t" : void 0,
			type: e,
			id: lo[e],
			pid: -1,
			inputTimeScale: 9e4,
			sequenceNumber: 0,
			samples: [],
			dropped: 0,
			duration: e === "audio" ? t : void 0
		};
	}
	resetInitSegment(t, n, r, i, a, o) {
		this.pmtParsed = !1, this._pmtId = -1, this._videoTrack = e.createTrack("video"), this._videoTrack.duration = i, this.videoIntegrityChecker = this.config.handleMpegTsVideoIntegrityErrors === "skip" ? new py(this.logger) : null, this._audioTrack = e.createTrack("audio", i), this._id3Track = e.createTrack("id3"), this._txtTrack = e.createTrack("text"), this._audioTrack.segmentCodec = "aac", this.videoParser = null, this.aacOverFlow = null, this.remainderData = null, this.audioCodec = n, this.videoCodec = r, t && this.demux(t, 0, o, a?.method === "SAMPLE-AES");
	}
	resetTimeStamp() {}
	resetContiguity() {
		let { _audioTrack: e, _videoTrack: t, _id3Track: n } = this;
		e && (e.pesData = null), t && (t.pesData = null), n && (n.pesData = null), this.videoParser = null, this.aacOverFlow = null, this.remainderData = null;
	}
	demux(t, n, r, i = !1, a = !1) {
		i || (this.sampleAes = null);
		let o, s = this._videoTrack, c = this.videoIntegrityChecker, l = this._audioTrack, u = this._id3Track, d = this._txtTrack, f = r.iframe, p = s.pid, m = s.pesData, h = l.pid, g = u.pid, _ = this._klvPid, v = l.pesData, y = u.pesData, b = null, x = null, S = this.pmtParsed, C = this._pmtId, w = t.length;
		if (this.remainderData &&= (t = tc(this.remainderData, t), w = t.length, null), w < ay && !a) return this.remainderData = t, {
			audioTrack: l,
			videoTrack: s,
			id3Track: u,
			textTrack: d
		};
		let T = Math.max(0, e.syncOffset(t));
		(w -= (w - T) % ay) < t.byteLength && !a && (this.remainderData = new Uint8Array(t.buffer, w, t.buffer.byteLength - w));
		let E = 0;
		for (let e = T; e < w; e += ay) if (t[e] === 71) {
			let n = !!(t[e + 1] & 64), a = sy(t, e), w = (t[e + 3] & 48) >> 4, E;
			if (w > 1) {
				if ((E = e + 5 + t[e + 4]) === e + ay) continue;
			} else E = e + 4;
			switch (a) {
				case p:
					n && (m && !(c != null && c.isCorrupted) && (o = fy(m, this.logger)) && (this.readyVideoParser(s.segmentCodec), this.videoParser !== null && this.videoParser.parsePES(s, d, o, !1, r)), m = {
						data: [],
						size: 0
					}, c?.reset(p)), c?.handlePacket(t.subarray(e)), m && (m.data.push(t.subarray(E, e + ay)), m.size += e + ay - E);
					break;
				case h:
					if (f) break;
					if (n) {
						if (v && (o = fy(v, this.logger))) switch (l.segmentCodec) {
							case "aac":
								this.parseAACPES(l, o, r);
								break;
							case "mp3": this.parseMPEGPES(l, o);
						}
						v = {
							data: [],
							size: 0
						};
					}
					v && (v.data.push(t.subarray(E, e + ay)), v.size += e + ay - E);
					break;
				case g:
					if (f) break;
					n && (y && (o = fy(y, this.logger)) && this.parseID3PES(u, o), y = {
						data: [],
						size: 0
					}), y && (y.data.push(t.subarray(E, e + ay)), y.size += e + ay - E);
					break;
				case _:
					if (f) break;
					n && (b && (o = fy(b, this.logger)) && this.parseKlvPES(u, o), b = {
						data: [],
						size: 0
					}), b && (b.data.push(t.subarray(E, e + ay)), b.size += e + ay - E);
					break;
				case 0:
					n && (E += t[E] + 1), C = this._pmtId = cy(t, E);
					break;
				case C: {
					n && (E += t[E] + 1);
					let a = ly(t, E, this.typeSupported, i, this.observer, this.logger, this.config, r);
					(p = a.videoPid) > 0 && (s.pid = p, s.segmentCodec = a.segmentVideoCodec), (h = a.audioPid) > 0 && (l.pid = h, l.segmentCodec = a.segmentAudioCodec), (g = a.id3Pid) > 0 && (u.pid = g), (_ = a.klvPid) > 0 && (this._klvPid = _), x !== null && !S && (this.logger.warn(`MPEG-TS PMT found at ${e} after unknown PID '${x}'. Backtracking to sync byte @${T} to parse all TS packets.`), x = null, e = T - 188), S = this.pmtParsed = !0;
					break;
				}
				case 17:
				case 8191: break;
				default: x = a;
			}
		} else E++;
		E > 0 && uy(this.observer, /* @__PURE__ */ Error(`Found ${E} TS packet/s that do not start with 0x47`), r, void 0, this.logger), s.pesData = m, l.pesData = v, u.pesData = y;
		let D = {
			audioTrack: l,
			videoTrack: s,
			id3Track: u,
			textTrack: d
		};
		return a && this.extractRemainingSamples(D, r), D;
	}
	flush(e, t) {
		let { remainderData: n } = this, r;
		return this.remainderData = null, r = n ? this.demux(n, 0, t, !1, !0) : {
			videoTrack: this._videoTrack,
			audioTrack: this._audioTrack,
			id3Track: this._id3Track,
			textTrack: this._txtTrack
		}, this.extractRemainingSamples(r, t), this.sampleAes ? this.decrypt(r, this.sampleAes) : r;
	}
	extractRemainingSamples(e, t) {
		let { audioTrack: n, videoTrack: r, id3Track: i, textTrack: a } = e, o = r.pesData, s = n.pesData, c = i.pesData, l = this.videoIntegrityChecker, u;
		if (o && !(l != null && l.isCorrupted) && (u = fy(o, this.logger)) ? (this.readyVideoParser(r.segmentCodec), this.videoParser !== null && (this.videoParser.parsePES(r, a, u, !0, t), r.pesData = null)) : r.pesData = o, s && (u = fy(s, this.logger))) {
			switch (n.segmentCodec) {
				case "aac":
					this.parseAACPES(n, u, t);
					break;
				case "mp3": this.parseMPEGPES(n, u);
			}
			n.pesData = null;
		} else s != null && s.size && this.logger.log("last AAC PES packet truncated,might overlap between fragments"), n.pesData = s;
		c && (u = fy(c, this.logger)) ? (this.parseID3PES(i, u), i.pesData = null) : i.pesData = c;
	}
	demuxSampleAes(e, t, n, r) {
		let i = this.demux(e, n, r, !0, !this.config.progressive), a = this.sampleAes = new lv(this.observer, this.config, t);
		return this.decrypt(i, a);
	}
	readyVideoParser(e) {
		this.videoParser === null && e === "avc" && (this.videoParser = new iy());
	}
	decrypt(e, t) {
		return new Promise((n) => {
			let { audioTrack: r, videoTrack: i } = e;
			r.samples && r.segmentCodec === "aac" ? t.decryptAacSamples(r.samples, 0, () => {
				i.samples ? t.decryptAvcSamples(i.samples, 0, 0, () => {
					n(e);
				}) : n(e);
			}) : i.samples && t.decryptAvcSamples(i.samples, 0, 0, () => {
				n(e);
			});
		});
	}
	destroy() {
		this.observer && this.observer.removeAllListeners(), this.config = this.logger = this.observer = null, this.aacOverFlow = this.videoParser = this.remainderData = this.sampleAes = null, this._videoTrack = this._audioTrack = this._id3Track = this._txtTrack = void 0, this.videoIntegrityChecker = null;
	}
	parseAACPES(e, t, n) {
		let r = 0, i = this.aacOverFlow, a = t.data, o, s, c;
		if (i) {
			this.aacOverFlow = null;
			let t = i.missing, n = i.sample.unit.byteLength;
			if (t === -1) a = tc(i.sample.unit, a);
			else {
				let o = n - t;
				i.sample.unit.set(a.subarray(0, t), o), e.samples.push(i.sample), r = i.missing;
			}
		}
		for (o = r, s = a.length; o < s - 1 && !s0(a, o); o++);
		if (o !== r) {
			let e, t = o < s - 1;
			if (e = t ? `AAC PES did not start with ADTS header,offset:${o}` : "No ADTS header found in AAC PES", uy(this.observer, Error(e), n, t, this.logger), !t) return;
		}
		if (u0(e, this.observer, a, o, this.audioCodec), t.pts !== void 0) c = t.pts;
		else if (i) {
			let t = d0(e.samplerate);
			c = i.sample.pts + t;
		} else {
			this.logger.warn("[tsdemuxer]: AAC PES unknown PTS");
			return;
		}
		let l = 0, u;
		for (; o < s;) {
			if (u = p0(e, a, o, c, l), o += u.length, u.missing) {
				this.aacOverFlow = u;
				break;
			}
			for (l++; o < s - 1 && !s0(a, o); o++);
		}
	}
	parseMPEGPES(e, t) {
		let n = t.data, r = n.length, i = 0, a = 0, o = t.pts;
		if (o === void 0) this.logger.warn("[tsdemuxer]: MPEG PES unknown PTS");
		else for (; a < r;) if (ov(n, a)) {
			let t = rv(e, n, a, o, i);
			if (t) a += t.length, i++;
			else break;
		} else a++;
	}
	parseAC3PES(e, t) {}
	parseID3PES(e, t) {
		if (t.pts === void 0) {
			this.logger.warn("[tsdemuxer]: ID3 PES unknown PTS");
			return;
		}
		let n = G({}, t, {
			type: this._videoTrack ? i1.emsg : i1.audioId3,
			duration: 1e400
		});
		e.samples.push(n);
	}
	parseKlvPES(e, t) {
		let n = t.pts ?? t.dts;
		if (n === void 0) {
			this.logger.warn("[tsdemuxer]: KLV PES unknown PTS and DTS");
			return;
		}
		let r = t.data;
		if (r.length < 16) {
			this.logger.warn("[tsdemuxer]: KLV PES payload too short");
			return;
		}
		let i = 0;
		for (; i < r.length && !(i + 16 > r.length);) {
			let a = i;
			if ((i += 16) >= r.length) break;
			let o = r[i];
			i += 1;
			let s = 0;
			if (o & 128) {
				let e = o & 127;
				if (e === 0 || e > 4 || i + e > r.length) {
					this.logger.warn("[tsdemuxer]: Invalid KLV length encoding");
					break;
				}
				for (let t = 0; t < e; t++) s = s << 8 | r[i + t];
				i += e;
			} else s = o;
			if (i + s > r.length) {
				this.logger.warn("[tsdemuxer]: KLV value extends beyond PES payload");
				break;
			}
			let c = i + s, l = r.subarray(a, c), u = {
				data: l,
				len: l.byteLength,
				pts: n,
				dts: t.dts ?? n,
				type: i1.misbklv,
				duration: 1e400
			};
			e.samples.push(u), i = c;
		}
	}
};
function sy(e, t) {
	return ((e[t + 1] & 31) << 8) + e[t + 2];
}
function cy(e, t) {
	return (e[t + 10] & 31) << 8 | e[t + 11];
}
function ly(e, t, n, r, i, a, o, s) {
	let c = {
		audioPid: -1,
		videoPid: -1,
		id3Pid: -1,
		klvPid: -1,
		segmentVideoCodec: "avc",
		segmentAudioCodec: "aac"
	}, l = (e[t + 1] & 15) << 8 | e[t + 2], u = t + 3 + l - 4, d = (e[t + 10] & 15) << 8 | e[t + 11];
	for (t += 12 + d; t < u;) {
		let l = sy(e, t), u = (e[t + 3] & 15) << 8 | e[t + 4];
		switch (e[t]) {
			case 207: if (!r) {
				dy("ADTS AAC", a);
				break;
			}
			case 15:
				c.audioPid === -1 && (c.audioPid = l);
				break;
			case 21:
				c.id3Pid === -1 && (c.id3Pid = l);
				break;
			case 219: if (!r) {
				dy("H.264", a);
				break;
			}
			case 27:
				c.videoPid === -1 && (c.videoPid = l);
				break;
			case 3:
			case 4:
				!n.mpeg && !n.mp3 ? a.log("MPEG audio found, not supported in this browser") : c.audioPid === -1 && (c.audioPid = l, c.segmentAudioCodec = "mp3");
				break;
			case 193: if (!r) {
				dy("AC-3", a);
				break;
			}
			case 129:
				a.warn("AC-3 in M2TS support not included in build");
				break;
			case 6:
				if (u > 0) {
					let n = t + 5, r = u;
					for (; r > 2;) {
						switch (e[n]) {
							case 106:
								c.audioPid === -1 && a.warn("AC-3 in M2TS support not included in build");
								break;
							case 5: c.klvPid === -1 && o.enableEmsgKLVMetadata && (c.klvPid = l, a.log(`KLV metadata PID found: ${l}`));
						}
						let t = e[n + 1] + 2;
						n += t, r -= t;
					}
				}
				break;
			case 194:
			case 135: return uy(i, /* @__PURE__ */ Error("Unsupported EC-3 in M2TS found"), s, void 0, a), c;
			case 36: return uy(i, /* @__PURE__ */ Error("Unsupported HEVC in M2TS found"), s, void 0, a), c;
		}
		t += u + 5;
	}
	return c;
}
function uy(e, t, n, r, i) {
	i.warn(`parsing error: ${t.message}`), e.emit(V.ERROR, V.ERROR, {
		type: z.MEDIA_ERROR,
		details: B.FRAG_PARSING_ERROR,
		fatal: !1,
		levelRetry: r,
		chunkMeta: n,
		error: t,
		reason: t.message
	});
}
function dy(e, t) {
	t.log(`${e} with AES-128-CBC encryption found in unencrypted stream`);
}
function fy(e, t) {
	let n = 0, r, i, a, o, s, c = e.data;
	if (!e || e.size === 0) return null;
	for (; c[0].length < 19 && c.length > 1;) c[0] = tc(c[0], c[1]), c.splice(1, 1);
	if (((r = c[0])[0] << 16) + (r[1] << 8) + r[2] === 1) {
		if ((i = (r[4] << 8) + r[5]) && i > e.size - 6) return null;
		let l = r[7];
		l & 192 && (o = (r[9] & 14) * 536870912 + (r[10] & 255) * 4194304 + (r[11] & 254) * 16384 + (r[12] & 255) * 128 + (r[13] & 254) / 2, l & 64 ? (s = (r[14] & 14) * 536870912 + (r[15] & 255) * 4194304 + (r[16] & 254) * 16384 + (r[17] & 255) * 128 + (r[18] & 254) / 2, o - s > 54e5 && (t.warn(`${Math.round((o - s) / 9e4)}s delta between PTS and DTS, align them`), o = s)) : s = o), a = r[8];
		let u = a + 9;
		if (e.size <= u) return null;
		e.size -= u;
		let d = new Uint8Array(e.size);
		for (let e = 0, t = c.length; e < t; e++) {
			r = c[e];
			let t = r.byteLength;
			if (u) {
				if (u > t) {
					u -= t;
					continue;
				}
				r = r.subarray(u), t -= u, u = 0;
			}
			d.set(r, n), n += t;
		}
		return i && (i -= a + 3), {
			data: d,
			pts: o,
			dts: s,
			len: i
		};
	}
	return null;
}
var py = class {
	constructor(e) {
		this.logger = void 0, this.pid = 0, this.lastContinuityCounter = -1, this.integrityState = "ok", this.logger = e;
	}
	get isCorrupted() {
		return this.integrityState !== "ok";
	}
	reset(e) {
		this.pid = e, this.lastContinuityCounter = -1, this.integrityState = "ok";
	}
	handlePacket(e) {
		if (e.byteLength < 4) return;
		let t = sy(e, 0);
		if (t !== this.pid) {
			this.logger.debug(`Packet PID mismatch, expected ${this.pid} got ${t}`);
			return;
		}
		let n = (e[3] & 48) >> 4;
		if (n === 0) return;
		let r = e[3] & 15, i = this.lastContinuityCounter;
		this.lastContinuityCounter = r;
		let a = !!(n & 1);
		if (n & 2 && e[4] != 0 && e[5] & 128 || i < 0) return;
		let o = a ? i + 1 & 15 : i;
		r === o ? e[1] & 128 && (this.logger.warn(`MPEG-TS Packet had TEI flag set for PID='${t}'`), this.integrityState = "tei-bit") : (this.logger.warn(`MPEG-TS Continuity Counter check failed for PID='${t}', CC=${r}, Expected-CC=${o} Last-CC=${i}`), this.integrityState = "cc-failed");
	}
}, my = class {
	static getSilentFrame(e, t) {
		if (e === "mp4a.40.2") {
			if (t === 1) return new Uint8Array([
				0,
				200,
				0,
				128,
				35,
				128
			]);
			if (t === 2) return new Uint8Array([
				33,
				0,
				73,
				144,
				2,
				25,
				0,
				35,
				128
			]);
			if (t === 3) return new Uint8Array([
				0,
				200,
				0,
				128,
				32,
				132,
				1,
				38,
				64,
				8,
				100,
				0,
				142
			]);
			if (t === 4) return new Uint8Array([
				0,
				200,
				0,
				128,
				32,
				132,
				1,
				38,
				64,
				8,
				100,
				0,
				128,
				44,
				128,
				8,
				2,
				56
			]);
			if (t === 5) return new Uint8Array([
				0,
				200,
				0,
				128,
				32,
				132,
				1,
				38,
				64,
				8,
				100,
				0,
				130,
				48,
				4,
				153,
				0,
				33,
				144,
				2,
				56
			]);
			if (t === 6) return new Uint8Array([
				0,
				200,
				0,
				128,
				32,
				132,
				1,
				38,
				64,
				8,
				100,
				0,
				130,
				48,
				4,
				153,
				0,
				33,
				144,
				2,
				0,
				178,
				0,
				32,
				8,
				224
			]);
		} else {
			if (t === 1) return new Uint8Array([
				1,
				64,
				34,
				128,
				163,
				78,
				230,
				128,
				186,
				8,
				0,
				0,
				0,
				28,
				6,
				241,
				193,
				10,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				94
			]);
			if (t === 2 || t === 3) return new Uint8Array([
				1,
				64,
				34,
				128,
				163,
				94,
				230,
				128,
				186,
				8,
				0,
				0,
				0,
				0,
				149,
				0,
				6,
				241,
				161,
				10,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				90,
				94
			]);
		}
	}
}, hy, gy = {
	video: new Uint8Array([
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		118,
		105,
		100,
		101,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		86,
		105,
		100,
		101,
		111,
		72,
		97,
		110,
		100,
		108,
		101,
		114,
		0
	]),
	audio: new Uint8Array([
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		115,
		111,
		117,
		110,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		83,
		111,
		117,
		110,
		100,
		72,
		97,
		110,
		100,
		108,
		101,
		114,
		0
	])
}, _y = new Uint8Array([
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0
]), e2 = new Uint8Array([
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0
]), t2 = new Uint8Array([
	0,
	0,
	0,
	1,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0
]), n2 = new Uint8Array([
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0
]), r2 = new Uint8Array([
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	1
]), i2 = new Uint8Array([
	105,
	115,
	111,
	109
]), a2 = new Uint8Array([
	97,
	118,
	99,
	49
]), o2 = new Uint8Array([
	0,
	0,
	0,
	1
]), s2 = class e {
	static box(e, ...t) {
		let n = 8, r = t.length, i = r;
		for (; r--;) n += t[r].byteLength;
		let a = new Uint8Array(n);
		for (ho(a, 0, n), ho(a, 4, e), r = 0, n = 8; r < i; r++) a.set(t[r], n), n += t[r].byteLength;
		return a;
	}
	static hdlr(t) {
		return e.box(q.hdlr, gy[t]);
	}
	static mdat(t) {
		return e.box(q.mdat, t);
	}
	static mdhd(t, n) {
		n *= t;
		let r = Math.floor(n / (co + 1)), i = Math.floor(n % (co + 1));
		return e.box(q.mdhd, new Uint8Array([
			1,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			2,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			3,
			t >> 24 & 255,
			t >> 16 & 255,
			t >> 8 & 255,
			t & 255,
			r >> 24,
			r >> 16 & 255,
			r >> 8 & 255,
			r & 255,
			i >> 24,
			i >> 16 & 255,
			i >> 8 & 255,
			i & 255,
			85,
			196,
			0,
			0
		]));
	}
	static mdia(t) {
		return e.box(q.mdia, e.mdhd(t.timescale || 0, t.duration || 0), e.hdlr(t.type), e.minf(t));
	}
	static mfhd(t) {
		return e.box(q.mfhd, new Uint8Array([
			0,
			0,
			0,
			0,
			t >> 24,
			t >> 16 & 255,
			t >> 8 & 255,
			t & 255
		]));
	}
	static minf(t) {
		return t.type === "audio" ? e.box(q.minf, e.box(q.smhd, n2), e.DINF, e.stbl(t)) : e.box(q.minf, e.box(q.vmhd, t2), e.DINF, e.stbl(t));
	}
	static moof(t, n, r) {
		return e.box(q.moof, e.mfhd(t), e.traf(r, n));
	}
	static moov(t) {
		let n = t.length, r = [];
		for (; n--;) r[n] = e.trak(t[n]);
		return e.box.apply(null, [q.moov, e.mvhd(t[0].timescale || 0, t[0].duration || 0)].concat(r).concat(e.mvex(t)));
	}
	static mvex(t) {
		let n = t.length, r = [];
		for (; n--;) r[n] = e.trex(t[n]);
		return e.box.apply(null, [q.mvex, ...r]);
	}
	static mvhd(t, n) {
		n *= t;
		let r = Math.floor(n / (co + 1)), i = Math.floor(n % (co + 1)), a = new Uint8Array([
			1,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			2,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			3,
			t >> 24 & 255,
			t >> 16 & 255,
			t >> 8 & 255,
			t & 255,
			r >> 24,
			r >> 16 & 255,
			r >> 8 & 255,
			r & 255,
			i >> 24,
			i >> 16 & 255,
			i >> 8 & 255,
			i & 255,
			0,
			1,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			64,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			255,
			255,
			255,
			255
		]);
		return e.box(q.mvhd, a);
	}
	static sdtp(t) {
		let n = t.samples || [], r = new Uint8Array(4 + n.length), i, a;
		for (i = 0; i < n.length; i++) a = n[i].flags, r[i + 4] = a.dependsOn << 4 | a.isDependedOn << 2 | a.hasRedundancy;
		return e.box(q.sdtp, r);
	}
	static stbl(t) {
		return e.box(q.stbl, e.stsd(t), e.box(q.stts, _y), e.box(q.stsc, _y), e.box(q.stsz, e2), e.box(q.stco, _y));
	}
	static avc1(t) {
		let n = [], r = [], i, a, o;
		for (i = 0; i < t.sps.length; i++) a = t.sps[i], o = a.byteLength, n.push(o >>> 8 & 255), n.push(o & 255), n = n.concat(Array.prototype.slice.call(a));
		for (i = 0; i < t.pps.length; i++) a = t.pps[i], o = a.byteLength, r.push(o >>> 8 & 255), r.push(o & 255), r = r.concat(Array.prototype.slice.call(a));
		let s = e.box(q.avcC, new Uint8Array([
			1,
			n[3],
			n[4],
			n[5],
			255,
			224 | t.sps.length
		].concat(n).concat([t.pps.length]).concat(r))), c = t.width, l = t.height, u = t.pixelRatio[0], d = t.pixelRatio[1];
		return e.box(q.avc1, new Uint8Array([
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			c >> 8 & 255,
			c & 255,
			l >> 8 & 255,
			l & 255,
			0,
			72,
			0,
			0,
			0,
			72,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			1,
			18,
			100,
			97,
			105,
			108,
			121,
			109,
			111,
			116,
			105,
			111,
			110,
			47,
			104,
			108,
			115,
			46,
			106,
			115,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			24,
			17,
			17
		]), s, e.box(q.btrt, new Uint8Array([
			0,
			28,
			156,
			128,
			0,
			45,
			198,
			192,
			0,
			45,
			198,
			192
		])), e.box(q.pasp, new Uint8Array([
			u >> 24,
			u >> 16 & 255,
			u >> 8 & 255,
			u & 255,
			d >> 24,
			d >> 16 & 255,
			d >> 8 & 255,
			d & 255
		])));
	}
	static esds(e) {
		let t = e.config, n = t.length;
		return new Uint8Array([
			0,
			0,
			0,
			0,
			3,
			23 + n,
			0,
			1,
			0,
			4,
			15 + n,
			64,
			21,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			5,
			n,
			...t,
			6,
			1,
			2
		]);
	}
	static audioStsd(e) {
		let t = e.samplerate || 0;
		return new Uint8Array([
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			e.channelCount || 0,
			0,
			16,
			0,
			0,
			0,
			0,
			t >> 8 & 255,
			t & 255,
			0,
			0
		]);
	}
	static mp4a(t) {
		return e.box(q.mp4a, e.audioStsd(t), e.box(q.esds, e.esds(t)));
	}
	static mp3(t) {
		return e.box(q[".mp3"], e.audioStsd(t));
	}
	static ac3(t) {
		return e.box(q["ac-3"], e.audioStsd(t), e.box(q.dac3, t.config));
	}
	static stsd(t) {
		let { segmentCodec: n } = t;
		if (t.type === "audio") {
			if (n === "aac") return e.box(q.stsd, r2, e.mp4a(t));
			if (n === "mp3" && t.codec === "mp3") return e.box(q.stsd, r2, e.mp3(t));
		} else if (t.pps && t.sps) {
			if (n === "avc") return e.box(q.stsd, r2, e.avc1(t));
		} else throw Error("video track missing pps or sps");
		throw Error(`unsupported ${t.type} segment codec (${n}/${t.codec})`);
	}
	static tkhd(t) {
		let n = t.id, r = (t.duration || 0) * (t.timescale || 0), i = t.width || 0, a = t.height || 0, o = Math.floor(r / (co + 1)), s = Math.floor(r % (co + 1));
		return e.box(q.tkhd, new Uint8Array([
			1,
			0,
			0,
			7,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			2,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			3,
			n >> 24 & 255,
			n >> 16 & 255,
			n >> 8 & 255,
			n & 255,
			0,
			0,
			0,
			0,
			o >> 24,
			o >> 16 & 255,
			o >> 8 & 255,
			o & 255,
			s >> 24,
			s >> 16 & 255,
			s >> 8 & 255,
			s & 255,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			64,
			0,
			0,
			0,
			i >> 8 & 255,
			i & 255,
			0,
			0,
			a >> 8 & 255,
			a & 255,
			0,
			0
		]));
	}
	static traf(t, n) {
		let r = e.sdtp(t), i = t.id, a = Math.floor(n / (co + 1)), o = Math.floor(n % (co + 1));
		return e.box(q.traf, e.box(q.tfhd, new Uint8Array([
			0,
			0,
			0,
			0,
			i >> 24,
			i >> 16 & 255,
			i >> 8 & 255,
			i & 255
		])), e.box(q.tfdt, new Uint8Array([
			1,
			0,
			0,
			0,
			a >> 24,
			a >> 16 & 255,
			a >> 8 & 255,
			a & 255,
			o >> 24,
			o >> 16 & 255,
			o >> 8 & 255,
			o & 255
		])), e.trun(t, r.length + 16 + 20 + 8 + 16 + 8 + 8), r);
	}
	static trak(t) {
		return t.duration = t.duration || 0xffffffff, e.box(q.trak, e.tkhd(t), e.mdia(t));
	}
	static trex(t) {
		let n = t.id;
		return e.box(q.trex, new Uint8Array([
			0,
			0,
			0,
			0,
			n >> 24,
			n >> 16 & 255,
			n >> 8 & 255,
			n & 255,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			1,
			0,
			1
		]));
	}
	static trun(t, n) {
		let r = t.samples || [], i = r.length, a = 12 + 16 * i, o = new Uint8Array(a), s, c, l, u, d, f;
		for (n += 8 + a, o.set([
			+(t.type === "video"),
			0,
			15,
			1,
			i >>> 24 & 255,
			i >>> 16 & 255,
			i >>> 8 & 255,
			i & 255,
			n >>> 24 & 255,
			n >>> 16 & 255,
			n >>> 8 & 255,
			n & 255
		], 0), s = 0; s < i; s++) c = r[s], l = c.duration, u = c.size, d = c.flags, f = c.cts, o.set([
			l >>> 24 & 255,
			l >>> 16 & 255,
			l >>> 8 & 255,
			l & 255,
			u >>> 24 & 255,
			u >>> 16 & 255,
			u >>> 8 & 255,
			u & 255,
			d.isLeading << 2 | d.dependsOn,
			d.isDependedOn << 6 | d.hasRedundancy << 4 | d.paddingValue << 1 | d.isNonSync,
			d.degradPrio & 61440,
			d.degradPrio & 15,
			f >>> 24 & 255,
			f >>> 16 & 255,
			f >>> 8 & 255,
			f & 255
		], 12 + 16 * s);
		return e.box(q.trun, o);
	}
	static initSegment(t) {
		let n = e.moov(t);
		return tc(e.FTYP, n);
	}
	static hvc1(e) {
		return /* @__PURE__ */ new Uint8Array();
	}
};
hy = s2, s2.FTYP = hy.box(q.ftyp, i2, o2, i2, a2), s2.DINF = hy.box(q.dinf, hy.box(q.dref, new Uint8Array([
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	1,
	0,
	0,
	0,
	12,
	117,
	114,
	108,
	32,
	0,
	0,
	0,
	1
])));
var c2 = 9e4;
function l2(e, t, n = 1, r = !1) {
	let i = e * t * n;
	return r ? Math.round(i) : i;
}
function u2(e, t = !1) {
	return l2(e, 1e3, 1 / c2, t);
}
function d2(e) {
	let t = [];
	for (let n in e) t[n] = e[n];
	return t;
}
function f2(e) {
	let { baseTime: t, timescale: n, trackId: r } = e;
	return `${t / n} (${t}/${n}) trackId: ${r}`;
}
var p2 = 1e4, m2 = 1024, h2 = 1152, g2 = 1536, _2 = 8589934592;
function e4(e, t, n, r) {
	return {
		duration: t,
		size: n,
		cts: r,
		flags: {
			isLeading: 0,
			isDependedOn: 0,
			hasRedundancy: 0,
			degradPrio: 0,
			dependsOn: e ? 2 : 1,
			isNonSync: +!e,
			paddingValue: 0
		}
	};
}
var t4 = class extends ei {
	constructor(e, t, n, r) {
		super("mp4-remuxer", r), this.observer = void 0, this.config = void 0, this.typeSupported = void 0, this.ISGenerated = !1, this._initPTS = null, this._initDTS = null, this.nextVideoTs = null, this.nextAudioTs = null, this.videoSampleDuration = null, this.isAudioContiguous = !1, this.isVideoContiguous = !1, this.videoTrackConfig = void 0, this.observer = e, this.config = t, this.typeSupported = n, this.ISGenerated = !1;
	}
	destroy() {
		this.config = this.videoTrackConfig = this._initPTS = this._initDTS = null;
	}
	resetTimeStamp(e) {
		let t = this._initPTS;
		t && e && e.trackId === t.trackId && e.baseTime === t.baseTime && e.timescale === t.timescale || this.log(`Reset initPTS: ${t && f2(t)} > ${e && f2(e)}`), this._initPTS = this._initDTS = e;
	}
	resetNextTimestamp() {
		this.log("reset next timestamp"), this.isVideoContiguous = !1, this.isAudioContiguous = !1;
	}
	resetInitSegment() {
		this.log("ISGenerated flag reset"), this.ISGenerated = !1, this.videoTrackConfig = void 0;
	}
	getVideoStartPts(e) {
		let t = !1, n = e[0].pts, r = e.reduce((e, r) => {
			let i = r.pts, a = i - e;
			return a < -4294967296 && (t = !0, i = n4(i, n), a = i - e), a > 0 ? e : i;
		}, n);
		return t && this.debug("PTS rollover detected"), r;
	}
	remux(e, t, n, r, i, a, o, s, c) {
		let l, u, d, f, p, m, h = i, g = i, _ = !c.iframe && e.pid > -1, v = t.pid > -1, y = t.samples.length, b = e.samples.length > 0, x = o && y > 0 || y > 1;
		if ((!_ || b) && (!v || x) || this.ISGenerated || o) {
			if (this.ISGenerated) {
				let e = this.videoTrackConfig;
				(e && (t.width !== e.width || t.height !== e.height || t.pixelRatio?.[0] !== e.pixelRatio?.[0] || t.pixelRatio?.[1] !== e.pixelRatio?.[1]) || !e && x || this.nextAudioTs === null && b) && this.resetInitSegment();
			}
			this.ISGenerated || (d = this.generateIS(e, t, i, a));
			let n = this.isVideoContiguous, r = -1, o;
			if (x && (r = r4(t.samples), !n && this.config.forceKeyFrameOnDiscontinuity)) {
				if (m = !0, r > 0) {
					this.warn(`Dropped ${r} out of ${y} video samples due to a missing keyframe`);
					let e = this.getVideoStartPts(t.samples);
					t.samples = t.samples.slice(r), t.dropped += r, o = g += (t.samples[0].pts - e) / t.inputTimeScale;
				} else r === -1 && (this.warn(`No keyframe found out of ${y} video samples`), m = !1);
			}
			if (this.ISGenerated) {
				if (b && x && i) {
					let n = this.getVideoStartPts(t.samples), r = (n4(e.samples[0].pts, n) - n) / t.inputTimeScale;
					h += Math.max(0, r), g += Math.max(0, -r);
				}
				if (b) {
					if (e.samplerate || (this.warn("regenerate InitSegment as audio detected"), d = this.generateIS(e, t, i, a)), u = this.remuxAudio(e, h, this.isAudioContiguous, a, v || x || s === U.AUDIO ? g : void 0, c), x) {
						let r = u ? u.endPTS - u.startPTS : 0;
						t.inputTimeScale || (this.warn("regenerate InitSegment as video detected"), d = this.generateIS(e, t, i, a)), l = this.remuxVideo(t, g, n, r, c);
					}
				} else x && (l = this.remuxVideo(t, g, n, 0, c));
				l && (l.firstKeyFrame = r, l.independent = r !== -1, l.firstKeyFramePTS = o);
			}
		}
		return this.ISGenerated && this._initPTS && this._initDTS && (n.samples.length && (p = i4(n, i, this._initPTS, this._initDTS)), r.samples.length && (f = a4(r, i, this._initPTS))), {
			audio: u,
			video: l,
			initSegment: d,
			independent: m,
			text: f,
			id3: p
		};
	}
	computeInitPts(e, t, n, r) {
		let i = Math.round(n * t), a = n4(e, i);
		if (a < i) for (this.log(`Adjusting PTS for rollover in timeline near ${(i - a) / t} ${r}`); a < i;) a += _2;
		return a - i;
	}
	generateIS(e, t, n, r) {
		let i = e.samples, a = t.samples, o = this.typeSupported, s = {}, c = this._initPTS, l = !c || r, u = "audio/mp4", d, f, p, m = -1;
		if (l && (d = f = 1e400), e.config && i.length) {
			switch (e.timescale = e.samplerate, e.segmentCodec) {
				case "mp3":
					o.mpeg ? (u = "audio/mpeg", e.codec = "") : o.mp3 && (e.codec = "mp3");
					break;
				case "ac3": e.codec = "ac-3";
			}
			if (s.audio = {
				id: "audio",
				container: u,
				codec: e.codec,
				initSegment: e.segmentCodec === "mp3" && o.mpeg ? /* @__PURE__ */ new Uint8Array() : s2.initSegment([e]),
				metadata: { channelCount: e.channelCount }
			}, l) {
				m = e.id, p = e.inputTimeScale;
				let t = this.computeInitPts(i[0].pts, p, n, "audio");
				(!c || p !== c.timescale || n === 0 && t < c.baseTime) && (d = f = t);
			}
		}
		if (t.sps && t.pps && a.length) {
			if (t.timescale = t.inputTimeScale, s.video = {
				id: "main",
				container: "video/mp4",
				codec: t.codec,
				initSegment: s2.initSegment([t]),
				metadata: {
					width: t.width,
					height: t.height
				}
			}, l) {
				m = t.id, p = t.inputTimeScale;
				let e = this.getVideoStartPts(a), r = n4(a[0].dts, e), i = this.computeInitPts(r, p, n, "video"), o = this.computeInitPts(e, p, n, "video");
				if (!c || p !== c.timescale || R(d) || n === 0 && o < c.baseTime) {
					f = Math.min(f, i);
					let e = !c && this.isVideoContiguous ? o : i;
					d = Math.min(d, e);
				}
			}
			this.videoTrackConfig = {
				width: t.width,
				height: t.height,
				pixelRatio: t.pixelRatio
			};
		}
		if (Object.keys(s).length) return this.ISGenerated = !0, l && R(d) ? (c && this.warn(`Timestamps at playlist time: ${r ? "" : "~"}${n} ${d / p} != initPTS: ${c.baseTime / c.timescale} (${c.baseTime}/${c.timescale}) trackId: ${c.trackId}`), this.log(`Found initPTS at playlist time: ${n} offset: ${d / p} (${d}/${p}) trackId: ${m}`), this._initPTS = {
			baseTime: d,
			timescale: p,
			trackId: m
		}, this._initDTS = {
			baseTime: f,
			timescale: p,
			trackId: m
		}) : d = p = void 0, {
			tracks: s,
			initPTS: d,
			timescale: p,
			trackId: m
		};
	}
	remuxVideo(e, t, n, r, i) {
		let a = e.inputTimeScale, o = e.samples, s = [], c = o.length, l = this._initPTS, u = l.baseTime * a / l.timescale, d = this.nextVideoTs, f = 8, p = this.videoSampleDuration, m, h, g = 1e400, _ = -1e400, v = !1;
		if (!n || d === null) {
			let e = u + t * a, r = o[0].pts - n4(o[0].dts, o[0].pts);
			mc() && d !== null && Math.abs(e - r - (d + u)) < 15e3 ? n = !0 : d = e - r - u;
		}
		let y = d + u;
		for (let e = 0; e < c; e++) {
			let t = o[e];
			t.pts = n4(t.pts, y), t.dts = n4(t.dts, y), t.dts < o[e > 0 ? e - 1 : e].dts && (v = !0);
		}
		v && o.sort(function(e, t) {
			let n = e.dts - t.dts, r = e.pts - t.pts;
			return n || r;
		}), m = o[0].dts, h = o[o.length - 1].dts;
		let b = h - m, x = b ? Math.round(b / (c - 1)) : p || e.inputTimeScale / 30;
		if (n) {
			let n = m - y, r = n > x, i = n < -1;
			if ((r || i) && (r ? this.warn(`${(e.segmentCodec || "").toUpperCase()}: ${u2(n, !0)} ms (${n}dts) hole between fragments detected at ${t.toFixed(3)}`) : this.warn(`${(e.segmentCodec || "").toUpperCase()}: ${u2(-n, !0)} ms (${n}dts) overlapping between fragments detected at ${t.toFixed(3)}`), !i || y >= o[0].pts || mc())) {
				m = y;
				let e = o[0].pts - n;
				if (r) o[0].dts = m, o[0].pts = e;
				else {
					let t = !0;
					for (let r = 0; r < o.length && !(o[r].dts > e && t); r++) {
						let e = o[r].pts;
						if (o[r].dts -= n, o[r].pts -= n, r < o.length - 1) {
							let n = o[r + 1].pts;
							t = n <= o[r].pts == n <= e;
						}
					}
				}
				this.log(`Video: Initial PTS/DTS adjusted: ${u2(e, !0)}/${u2(m, !0)}, delta: ${u2(n, !0)} ms`);
			}
		}
		m = Math.max(0, m);
		let S = 0, C = 0, w = m;
		for (let e = 0; e < c; e++) {
			let t = o[e], n = t.units, r = n.length, i = 0;
			for (let e = 0; e < r; e++) i += n[e].data.length;
			C += i, S += r, t.length = i, t.dts < w ? (t.dts = w, w += x / 4 | 0 || 1) : w = t.dts, g = Math.min(t.pts, g), _ = Math.max(t.pts, _);
		}
		h = o[c - 1].dts;
		let T = C + 4 * S + 8, E;
		try {
			E = new Uint8Array(T);
		} catch (e) {
			this.observer.emit(V.ERROR, V.ERROR, {
				type: z.MUX_ERROR,
				details: B.REMUX_ALLOC_ERROR,
				fatal: !1,
				chunkMeta: i,
				error: e,
				bytes: T,
				reason: `fail allocating video mdat ${T}`
			});
			return;
		}
		ho(E, 0, T), ho(E, 4, q.mdat);
		let D = !1, O = 1e400, k = 1e400, A = -1e400, j = -1e400;
		for (let e = 0; e < c; e++) {
			let t = o[e], l = t.units, d = 0, m;
			for (let e = 0, t = l.length; e < t; e++) {
				let t = l[e], n = t.data, r = t.data.byteLength;
				ho(E, f, r), f += 4, E.set(n, f), f += r, d += 4 + r;
			}
			if (e < c - 1) p = o[e + 1].dts - t.dts, m = o[e + 1].pts - t.pts;
			else {
				let n = this.config, i = e > 0 ? t.dts - o[e - 1].dts : x;
				if (m = e > 0 ? t.pts - o[e - 1].pts : x, n.stretchShortVideoTrack && this.nextAudioTs !== null) {
					let e = Math.floor(n.maxBufferHole * a), o = (r ? g + r * a : this.nextAudioTs + u) - t.pts;
					o > e ? ((p = o - i) < 0 ? p = i : D = !0, this.log(`It is approximately ${o / 90} ms to the next segment; using duration ${p / 90} ms for the last video frame.`)) : p = i;
				} else p = i;
			}
			let h = Math.round(t.pts - t.dts);
			if (O = Math.min(O, p), A = Math.max(A, p), k = Math.min(k, m), j = Math.max(j, m), !n && e === 0 && h > p) {
				let e = Math.round(h / x) * x;
				e - h === 1 && (this.log(`pad first CTS ${h} -> ${e} of sn: ${i.sn}`), h = e);
			}
			s.push(e4(t.key, p, d, h));
		}
		if (s.length) {
			let e = mc();
			if (e) {
				if (e < 70) {
					let e = s[0].flags;
					e.dependsOn = 2, e.isNonSync = 0;
				}
			} else if (pc() && j - k < A - O && x / A < .025 && s[0].cts === 0) {
				this.warn("Found irregular gaps in sample duration. Using PTS instead of DTS to determine MP4 sample duration.");
				let e = m;
				for (let t = 0, n = s.length; t < n; t++) {
					let r = e + s[t].duration, i = e + s[t].cts;
					if (t < n - 1) {
						let e = r + s[t + 1].cts;
						s[t].duration = e - i;
					} else s[t].duration = t ? s[t - 1].duration : x;
					s[t].cts = 0, e = r;
				}
			}
		}
		p = D || !p ? x : p;
		let M = h + p;
		this.nextVideoTs = d = M - u, this.videoSampleDuration = p, this.isVideoContiguous = !0;
		let N = {
			data1: s2.moof(i.sn, m, G(e, { samples: s })),
			data2: E,
			startPTS: (g - u) / a,
			endPTS: (_ + p - u) / a,
			startDTS: (m - u) / a,
			endDTS: d / a,
			type: "video",
			hasAudio: !1,
			hasVideo: !0,
			nb: s.length,
			dropped: e.dropped
		};
		return e.samples = [], e.dropped = 0, N;
	}
	getSamplesPerFrame(e) {
		switch (e.segmentCodec) {
			case "mp3": return h2;
			case "ac3": return g2;
			default: return m2;
		}
	}
	remuxAudio(e, t, n, r, i, a) {
		let o = e.inputTimeScale, s = o / (e.samplerate ? e.samplerate : o), c = this.getSamplesPerFrame(e), l = c * s, u = this._initPTS, d = e.segmentCodec === "mp3" && this.typeSupported.mpeg, f = [], p = i !== void 0, m = e.samples, h = d ? 0 : 8, g = this.nextAudioTs || -1, _ = u.baseTime * o / u.timescale, v = _ + t * o;
		if (this.isAudioContiguous = n ||= m.length && g > 0 && (r && Math.abs(v - (g + _)) < 9e3 || Math.abs(n4(m[0].pts, v) - (g + _)) < 20 * l), m.forEach(function(e) {
			e.pts = n4(e.pts, v);
		}), !n || g < 0) {
			let e = m.length;
			if (m = m.filter((e) => e.pts >= 0), e !== m.length && this.warn(`Removed ${m.length - e} of ${e} samples (initPTS ${_} / ${o})`), !m.length) return;
			g = i === 0 ? 0 : r && !p ? Math.max(0, v - _) : m[0].pts - _;
		}
		if (e.segmentCodec === "aac") {
			let t = this.config.maxAudioFramesDrift;
			for (let n = 0, r = g + _; n < m.length; n++) {
				let i = m[n], a = i.pts, s = a - r, c = Math.abs(1e3 * s / o);
				if (s <= -t * l && p) n === 0 && (this.warn(`Audio frame @ ${(a / o).toFixed(3)}s overlaps marker by ${Math.round(1e3 * s / o)} ms.`), this.nextAudioTs = g = a - _, r = a);
				else if (s >= t * l && c < p2 && p) {
					let t = Math.round(s / l);
					for (r = a - t * l; r < _ && t && l;) t--, r += l;
					n === 0 && (this.nextAudioTs = g = r - _), this.warn(`Injecting ${t} audio frames @ ${((r - _) / o).toFixed(3)}s due to ${Math.round(1e3 * s / o)} ms gap.`);
					for (let a = 0; a < t; a++) {
						let t = my.getSilentFrame(e.parsedCodec || e.manifestCodec || e.codec, e.channelCount);
						t ||= (this.log("Unable to get silent frame for given audio codec; duplicating last frame instead."), i.unit.subarray()), m.splice(n, 0, {
							unit: t,
							pts: r
						}), r += l, n++;
					}
				}
				i.pts = r, r += l;
			}
		}
		let y = null, b = null, x, S = 0, C = m.length;
		for (; C--;) S += m[C].unit.byteLength;
		for (let t = 0, r = m.length; t < r; t++) {
			let r = m[t], i = r.unit, o = r.pts;
			if (b !== null) {
				let e = f[t - 1];
				e.duration = Math.round((o - b) / s);
			} else if (n && e.segmentCodec === "aac" && (o = g + _), y = o, S > 0) {
				S += h;
				try {
					x = new Uint8Array(S);
				} catch (e) {
					this.observer.emit(V.ERROR, V.ERROR, {
						type: z.MUX_ERROR,
						details: B.REMUX_ALLOC_ERROR,
						fatal: !1,
						chunkMeta: a,
						error: e,
						bytes: S,
						reason: `fail allocating audio mdat ${S}`
					});
					return;
				}
				d || (ho(x, 0, S), ho(x, 4, q.mdat));
			} else return;
			x && x.set(i, h);
			let l = i.byteLength;
			h += l, f.push(e4(!0, c, l, 0)), b = o;
		}
		let w = f.length;
		if (!w) return;
		let T = f[f.length - 1];
		g = b - _, this.nextAudioTs = g + s * T.duration;
		let E = d ? /* @__PURE__ */ new Uint8Array() : s2.moof(e.sequenceNumber++, y / s, G({}, e, { samples: f }));
		e.samples = [];
		let D = (y - _) / o, O = this.nextAudioTs / o, k = {
			data1: E,
			data2: x,
			startPTS: D,
			endPTS: O,
			startDTS: D,
			endDTS: O,
			type: "audio",
			hasAudio: !0,
			hasVideo: !1,
			nb: w
		};
		return this.isAudioContiguous = !0, k;
	}
};
function n4(e, t) {
	let n;
	if (t === null) return e;
	for (n = t < e ? -8589934592 : _2; Math.abs(e - t) > 4294967296;) e += n;
	return e;
}
function r4(e) {
	for (let t = 0; t < e.length; t++) if (e[t].key) return t;
	return -1;
}
function i4(e, t, n, r) {
	let i = e.samples.length;
	if (!i) return;
	let a = e.inputTimeScale;
	for (let o = 0; o < i; o++) {
		let i = e.samples[o];
		i.pts = n4(i.pts - n.baseTime * a / n.timescale, t * a) / a, i.dts = n4(i.dts - r.baseTime * a / r.timescale, t * a) / a;
	}
	let o = e.samples;
	return e.samples = [], { samples: o };
}
function a4(e, t, n) {
	let r = e.samples.length;
	if (!r) return;
	let i = e.inputTimeScale;
	for (let a = 0; a < r; a++) {
		let r = e.samples[a];
		r.pts = n4(r.pts - n.baseTime * i / n.timescale, t * i) / i;
	}
	e.samples.sort((e, t) => e.pts - t.pts);
	let a = e.samples;
	return e.samples = [], { samples: a };
}
var o4 = class extends ei {
	constructor(e, t, n, r) {
		super("passthrough-remuxer", r), this.observer = void 0, this.emitInitSegment = !1, this.audioCodec = void 0, this.videoCodec = void 0, this.initData = void 0, this.initPTS = null, this.initTracks = void 0, this.lastEndTime = null, this.isVideoContiguous = !1, this.videoOnlyRemux = !1, this.decryptdata = null, this.pendingInitSegment = void 0, this.observer = e;
	}
	destroy() {
		this.observer && this.observer.removeAllListeners(), this.observer = null;
	}
	resetTimeStamp(e) {
		this.lastEndTime = null;
		let t = this.initPTS;
		t && e && t.baseTime === e.baseTime && t.timescale === e.timescale || (this.initPTS = e);
	}
	resetNextTimestamp() {
		this.isVideoContiguous = !1, this.lastEndTime = null;
	}
	resetInitSegment(e, t, n, r) {
		this.audioCodec = t, this.videoCodec = n, this.decryptdata = r, this.pendingInitSegment = e, this.videoOnlyRemux = !1, this.initTracks = void 0, this.initData = void 0, this.emitInitSegment = !0;
	}
	generateInitSegment(e, t, n) {
		this.videoOnlyRemux = !1;
		let { audioCodec: r, videoCodec: i } = this;
		if (!(e != null && e.byteLength)) {
			this.initTracks = void 0, this.initData = void 0;
			return;
		}
		let { audio: a, video: o } = this.initData = n || ts(e);
		if (t) cs(e, t);
		else {
			let e = a || o;
			e != null && e.encrypted && this.warn(`Init segment with encrypted track with has no key ("${e.codec}")!`);
		}
		a && (r = l4(a, W.AUDIO, this)), o && (i = l4(o, W.VIDEO, this));
		let s = {};
		a && o ? s.audiovideo = {
			container: "video/mp4",
			codec: r + "," + i,
			supplemental: o.supplemental,
			encrypted: o.encrypted,
			initSegment: e,
			id: "main"
		} : a ? s.audio = {
			container: "audio/mp4",
			codec: r,
			encrypted: a.encrypted,
			initSegment: e,
			id: "audio"
		} : o ? s.video = {
			container: "video/mp4",
			codec: i,
			supplemental: o.supplemental,
			encrypted: o.encrypted,
			initSegment: e,
			id: "main"
		} : this.warn("initSegment does not contain moov or trak boxes."), this.initTracks = s;
	}
	remux(e, t, n, r, i, a, o, s, c, l, u) {
		var d, f;
		let { initPTS: p, lastEndTime: m } = this, h = {
			audio: void 0,
			video: void 0,
			text: void 0,
			id3: n,
			initSegment: void 0
		};
		R(m) || (m = this.lastEndTime = i || 0);
		let g = t.samples;
		if (!g.length) return h;
		let _ = this.pendingInitSegment;
		_ && (this.pendingInitSegment = void 0, this.generateInitSegment(_, this.decryptdata, l));
		let v = {
			initPTS: void 0,
			timescale: void 0,
			trackId: void 0
		}, y = this.initData;
		if ((d = y) != null && d.length || (this.generateInitSegment(g), y = this.initData), !((f = y) != null && f.length)) return this.warn("Failed to generate initSegment."), h;
		this.emitInitSegment &&= (v.tracks = this.initTracks, h.initSegment = v, !1);
		let b = u ? u.tracks : hs(g, y, c, this, !1), x = y.audio ? b[y.audio.id] : null, S = y.video ? b[y.video.id] : null, C = !!y.audio, w = !!y.video, T = "";
		C && (T += "audio"), w && (T += "video");
		let E = s4(S, 1e400), D = s4(x, 1e400), O = s4(S, 0, !0), k = s4(x, 0, !0), A = i, j = 0;
		S && x && y.audio && (D > O || E > k) && this.warn(`audio and video track sample timestamps do not overlap. v: ${E}-${O} a: ${D}-${k}}`, S, x);
		let M = !!x && (!S || !p && D < E || !!p && p.trackId === y.audio.id), N = M ? x : S;
		if (!N) return this.log(`No media samples found in ${s} ${c.level} ${c.part === -1 ? "" : `part: ${c.part} of`} sn: ${c.sn} at playlist time: ${i}`), h;
		let ee = g, te;
		j = M ? k - D : O - E;
		let ne = N.timescale, re = N.start - i * ne, ie = M ? y.audio.id : y.video.id;
		A = N.start / ne;
		let ae = !!p && c.id > 1, oe = (N.ptsMin ?? N.start) / ne, se = !!p && oe < p.baseTime / p.timescale;
		if (!ae && (a || !p) && (c4(p, A, i, j) || se || ne !== p.timescale)) {
			let e = !1, t = M ? "audio" : "video";
			if (p) {
				let n = i === 0 ? 1 + A / 1 : A / i;
				e = !se && A >= 0 && Math.abs(1 - n) < .001, this.log(`${t} timestamps in track ${ie} at playlist time: ${a ? "" : "~"}${i} maps to ${A} with initPTS: ${p.baseTime / p.timescale} (${re / ne - p.baseTime / p.timescale}s diff) (${T}) drift estimate: ${n} ${e ? "(ignoring drift)" : "remapping timestamps (initPTS)"}`);
			}
			e || (this.log(`Found initPTS in ${t} track ${ie} at playlist time: ${i} offset: ${A - i} (${re}/${ne})`), p = null, v.initPTS = re, v.timescale = ne, v.trackId = ie);
		}
		p ? (v.initPTS = p.baseTime, v.timescale = p.timescale, v.trackId = p.trackId) : (v.timescale && v.trackId !== void 0 && v.initPTS !== void 0 || (this.warn("Could not set initPTS"), v.initPTS = A, v.timescale = 1, v.trackId = -1), this.initPTS = p = {
			baseTime: v.initPTS,
			timescale: v.timescale,
			trackId: v.trackId
		});
		let ce = A - p.baseTime / p.timescale, le = ce + j, ue = w && N?.ptsMin !== void 0 ? N.ptsMin / N.timescale - p.baseTime / p.timescale : ce, de = w && N != null && N.ptsMax ? N.ptsMax / N.timescale - p.baseTime / p.timescale : le;
		j > 0 ? this.lastEndTime = le : (this.warn("Duration parsed from mp4 should be greater than zero"), this.resetNextTimestamp());
		let P = (y.audio ? y.audio.encrypted : !1) || (y.video ? y.video.encrypted : !1), fe = {
			data1: ee,
			data2: te,
			startPTS: ue,
			startDTS: ce,
			endPTS: de,
			endDTS: le,
			type: T,
			hasAudio: C,
			hasVideo: w,
			nb: 1,
			dropped: 0,
			encrypted: P
		};
		h.audio = C && !w ? fe : void 0, h.video = w ? fe : void 0;
		let pe = this.isVideoContiguous, F = S?.sampleCount;
		if (F) {
			let e = S.keyFrameIndex, t = e !== -1;
			fe.nb = F, fe.dropped = e === 0 || pe ? 0 : t ? e : F, fe.independent = t, fe.firstKeyFrame = e, t && S.keyFrameStart !== void 0 && (fe.firstKeyFramePTS = S.keyFrameStart / S.timescale - p.baseTime / p.timescale), pe || (h.independent = t), this.isVideoContiguous ||= t, fe.dropped && this.warn(`fmp4 does not start with IDR: firstIDR ${e}/${F} dropped: ${fe.dropped} start: ${fe.firstKeyFramePTS || "NA"}`);
		}
		return h.initSegment = v, h.id3 = i4(n, i, p, p), r.samples.length && (h.text = a4(r, i, p)), h;
	}
};
function s4(e, t, n = !1) {
	return e?.start === void 0 ? t : (e.start + (n ? e.duration : 0)) / e.timescale;
}
function c4(e, t, n, r) {
	if (e === null) return !0;
	let i = Math.max(r, 1), a = t - e.baseTime / e.timescale;
	return Math.abs(a - n) >= i;
}
function l4(e, t, n) {
	let r = e.codec;
	return r && r.length > 4 ? r : t === W.AUDIO ? r === "ec-3" || r === "ac-3" || r === "alac" ? r : r === "fLaC" || r === "Opus" ? ll(r, !1) : (n.warn(`Unhandled audio codec "${r}" in mp4 MAP`), r || "mp4a") : r === "mjpg" ? r : (n.warn(`Unhandled video codec "${r}" in mp4 MAP`), r || "avc1");
}
var u4;
try {
	u4 = self.performance.now.bind(self.performance);
} catch {
	u4 = Date.now;
}
var d4 = [
	{
		demux: mv,
		remux: o4
	},
	{
		demux: oy,
		remux: t4
	},
	{
		demux: uv,
		remux: t4
	},
	{
		demux: fv,
		remux: t4
	}
], f4 = class {
	constructor(e, t, n, r, i, a) {
		this.asyncResult = !1, this.logger = void 0, this.observer = void 0, this.typeSupported = void 0, this.config = void 0, this.id = void 0, this.demuxer = void 0, this.remuxer = void 0, this.decrypter = void 0, this.probe = void 0, this.decryptionPromise = null, this.transmuxConfig = void 0, this.currentTransmuxState = void 0, this.observer = e, this.typeSupported = t, this.config = n, this.id = i, this.logger = a;
	}
	configure(e) {
		this.transmuxConfig = e, this.decrypter && this.decrypter.reset();
	}
	push(e, t, n, r) {
		if (!this.observer) return m4(n);
		let i = n.transmuxing;
		i.executeStart = u4();
		let a = new Uint8Array(e), { currentTransmuxState: o, transmuxConfig: s } = this;
		r && (this.currentTransmuxState = r);
		let { contiguous: c, discontinuity: l, trackSwitch: u, accurateTimeOffset: d, timeOffset: f, initSegmentChange: p } = r || o, { audioCodec: m, videoCodec: h, defaultInitPts: g, duration: _, initSegmentData: v } = s, y = p4(a, t);
		if (y && cf(y.method)) {
			let e = this.getDecrypter(), t = lf(y.method);
			return this.asyncResult = !0, this.decryptionPromise = e.decrypt(a, y.key.buffer, y.iv.buffer, t, n.decryptRange).then((e) => {
				let t = this.push(e, null, n);
				return this.decryptionPromise = null, t;
			}), this.decryptionPromise;
		}
		let b = this.needsProbing(l, u);
		if (b) {
			let e = n.iframe && v && oy.probe(v, this.logger) ? v : a, t = this.configureTransmuxer(e);
			if (t) return this.logger.warn(`[transmuxer] ${t.message}`), this.observer.emit(V.ERROR, V.ERROR, {
				type: z.MEDIA_ERROR,
				details: B.FRAG_PARSING_ERROR,
				fatal: !1,
				error: t,
				reason: t.message
			}), i.executeEnd = u4(), m4(n);
		}
		(l || u || p || b) && this.resetInitSegment(v, m, h, _, t, n), (l || p || b) && this.resetInitialTimestamp(g), c || this.resetContiguity();
		let x = this.transmux(a, y, f, d, n);
		this.asyncResult = h4(x);
		let S = this.currentTransmuxState;
		return S.contiguous = !0, S.discontinuity = !1, S.trackSwitch = !1, i.executeEnd = u4(), x;
	}
	flush(e) {
		let t = e.transmuxing;
		t.executeStart = u4();
		let { decrypter: n, currentTransmuxState: r, decryptionPromise: i } = this;
		if (i) return this.asyncResult = !0, i.then(() => this.flush(e));
		let a = [], { timeOffset: o } = r;
		if (n) {
			let t = n.flush();
			t && a.push(this.push(t.buffer, null, e));
		}
		let { demuxer: s, remuxer: c } = this;
		if (!s || !c) {
			t.executeEnd = u4();
			let n = [m4(e)];
			return this.asyncResult ? Promise.resolve(n) : n;
		}
		let l = s.flush(o, e);
		return h4(l) ? (this.asyncResult = !0, l.then((t) => (this.flushRemux(a, t, e), a))) : (this.flushRemux(a, l, e), this.asyncResult ? Promise.resolve(a) : a);
	}
	flushRemux(e, t, n) {
		if (!this.remuxer) return;
		let { audioTrack: r, videoTrack: i, id3Track: a, textTrack: o } = t, { accurateTimeOffset: s, timeOffset: c } = this.currentTransmuxState;
		this.logger.log(`[transmuxer.ts]: Flushed ${this.id} sn: ${n.sn}${n.part > -1 ? " part: " + n.part : ""} of ${this.id} playlist ${n.level}`);
		let l = this.remuxer.remux(r, i, a, o, c, s, !0, this.id, n, t.initData, t.sampleData);
		e.push({
			remuxResult: l,
			chunkMeta: n
		}), n.transmuxing.executeEnd = u4();
	}
	resetInitialTimestamp(e) {
		let { demuxer: t, remuxer: n } = this;
		t && n && (t.resetTimeStamp(e), n.resetTimeStamp(e));
	}
	resetContiguity() {
		let { demuxer: e, remuxer: t } = this;
		e && t && (e.resetContiguity(), t.resetNextTimestamp());
	}
	resetInitSegment(e, t, n, r, i, a) {
		let { demuxer: o, remuxer: s } = this;
		o && s && (o.resetInitSegment(e, t, n, r, i, a), s.resetInitSegment(e, t, n, i));
	}
	destroy() {
		this.demuxer &&= (this.demuxer.destroy(), void 0), this.remuxer &&= (this.remuxer.destroy(), void 0), this.observer && this.observer.removeAllListeners(), this.decryptionPromise = null, this.decrypter = this.observer = void 0, this.logger = this.config = this.probe = void 0;
	}
	transmux(e, t, n, r, i) {
		return t?.method === "SAMPLE-AES" ? this.transmuxSampleAes(e, t, n, r, i) : this.transmuxUnencrypted(e, n, r, i);
	}
	transmuxUnencrypted(e, t, n, r) {
		let { demuxer: i, remuxer: a } = this;
		if (!i || !a) return m4(r);
		let o = i.demux(e, t, r, !1, !this.config.progressive), { audioTrack: s, videoTrack: c, id3Track: l, textTrack: u } = o;
		return {
			remuxResult: a.remux(s, c, l, u, t, n, !1, this.id, r, o.initData, o.sampleData),
			chunkMeta: r
		};
	}
	transmuxSampleAes(e, t, n, r, i) {
		return this.demuxer ? this.demuxer.demuxSampleAes(e, t, n, i).then((e) => ({
			remuxResult: this.remuxer.remux(e.audioTrack, e.videoTrack, e.id3Track, e.textTrack, n, r, !1, this.id, i, e.initData, e.sampleData),
			chunkMeta: i
		})) : Promise.reject(/* @__PURE__ */ Error("no demuxer"));
	}
	configureTransmuxer(e) {
		let { config: t, observer: n, typeSupported: r } = this, i;
		if (!n) return;
		try {
			for (let t = 0, n = d4.length; t < n; t++) {
				var a;
				if ((a = d4[t].demux) != null && a.probe(e, this.logger)) {
					i = d4[t];
					break;
				}
			}
		} catch (e) {
			return e;
		}
		if (!i) return /* @__PURE__ */ Error("Failed to find demuxer by probing fragment data");
		let o = this.demuxer, s = this.remuxer, c = i.demux, l = i.remux;
		o && o instanceof c || (this.logger.log(`Using ${c.name}`), this.demuxer = new c(n, t, r, this.logger), this.probe = c.probe), s && s instanceof l || (this.logger.log(`Using ${l.name}`), this.remuxer = new l(n, t, r, this.logger));
	}
	needsProbing(e, t) {
		return !this.demuxer || !this.remuxer || e || t;
	}
	getDecrypter() {
		let e = this.decrypter;
		return e ||= this.decrypter = new sg(this.config);
	}
};
function p4(e, t) {
	let n = null;
	return e.byteLength > 0 && t?.key != null && t.iv !== null && t.method != null && (n = t), n;
}
var m4 = (e) => ({
	remuxResult: {},
	chunkMeta: e
});
function h4(e) {
	return "then" in e && e.then instanceof Function;
}
var g4 = class {
	constructor(e, t, n, r, i) {
		this.audioCodec = void 0, this.videoCodec = void 0, this.initSegmentData = void 0, this.duration = void 0, this.defaultInitPts = void 0, this.audioCodec = e, this.videoCodec = t, this.initSegmentData = n, this.duration = r, this.defaultInitPts = i || null;
	}
}, _4 = class {
	constructor(e, t, n, r, i, a) {
		this.discontinuity = void 0, this.contiguous = void 0, this.accurateTimeOffset = void 0, this.trackSwitch = void 0, this.timeOffset = void 0, this.initSegmentChange = void 0, this.discontinuity = e, this.contiguous = t, this.accurateTimeOffset = n, this.trackSwitch = r, this.timeOffset = i, this.initSegmentChange = a;
	}
}, e3 = 0, t3 = class {
	constructor(e, t, n, r) {
		this.error = null, this.hls = void 0, this.id = void 0, this.instanceNo = e3++, this.observer = void 0, this.frag = null, this.part = null, this.useWorker = void 0, this.workerContext = null, this.transmuxer = null, this.onTransmuxComplete = void 0, this.onFlush = void 0, this.onWorkerMessage = (e) => {
			let t = e.data, n = this.hls;
			if (n && t != null && t.event && t.instanceNo === this.instanceNo) switch (t.event) {
				case "init": {
					let e = this.workerContext?.objectURL;
					e && self.URL.revokeObjectURL(e);
					break;
				}
				case "transmuxComplete":
					this.handleTransmuxComplete(t.data);
					break;
				case "flush":
					this.onFlush(t.data);
					break;
				case "workerLog":
					n.logger[t.data.logType] && n.logger[t.data.logType](t.data.message);
					break;
				default: t.data = t.data || {}, t.data.frag = this.frag, t.data.part = this.part, t.data.id = this.id, n.trigger(t.event, t.data);
			}
		}, this.onWorkerError = (e) => {
			if (!this.hls) return;
			let t = /* @__PURE__ */ Error(`${e.message}  (${e.filename}:${e.lineno})`);
			this.hls.config.enableWorker = !1, this.hls.logger.warn(`Error in "${this.id}" Web Worker, fallback to inline`), this.hls.trigger(V.ERROR, {
				type: z.OTHER_ERROR,
				details: B.INTERNAL_EXCEPTION,
				fatal: !1,
				event: "demuxerWorker",
				error: t
			});
		};
		let i = e.config;
		this.hls = e, this.id = t, this.useWorker = !!i.enableWorker, this.onTransmuxComplete = n, this.onFlush = r;
		let a = (e, t) => {
			t ||= {}, t.frag = this.frag || void 0, e === V.ERROR && (t = t, t.parent = this.id, t.part = this.part, this.error = t.error), this.hls.trigger(e, t);
		};
		this.observer = new m_(), this.observer.on(V.FRAG_DECRYPTED, a), this.observer.on(V.ERROR, a);
		let o = ml(i.preferManagedMediaSource);
		if (this.useWorker && typeof Worker < "u") {
			let n = this.hls.logger;
			if (i.workerPath || _1()) {
				try {
					i.workerPath ? (n.log(`loading Web Worker ${i.workerPath} for "${t}"`), this.workerContext = t0(i.workerPath)) : (n.log(`injecting Web Worker for "${t}"`), this.workerContext = e0());
					let { worker: e } = this.workerContext;
					e.addEventListener("message", this.onWorkerMessage), e.addEventListener("error", this.onWorkerError), e.postMessage({
						instanceNo: this.instanceNo,
						cmd: "init",
						typeSupported: o,
						id: t,
						config: du(i)
					});
				} catch (r) {
					n.warn(`Error setting up "${t}" Web Worker, fallback to inline`, r), this.terminateWorker(), this.error = null, this.transmuxer = new f4(this.observer, o, i, "", t, e.logger);
				}
				return;
			}
		}
		this.transmuxer = new f4(this.observer, o, i, "", t, e.logger);
	}
	reset() {
		if (this.frag = null, this.part = null, this.workerContext) {
			let e = this.instanceNo;
			this.instanceNo = e3++;
			let t = this.hls.config, n = ml(t.preferManagedMediaSource);
			this.workerContext.worker.postMessage({
				instanceNo: this.instanceNo,
				cmd: "reset",
				resetNo: e,
				typeSupported: n,
				id: this.id,
				config: du(t)
			});
		}
	}
	terminateWorker() {
		if (this.workerContext) {
			let { worker: e } = this.workerContext;
			this.workerContext = null, e.removeEventListener("message", this.onWorkerMessage), e.removeEventListener("error", this.onWorkerError), n0(this.hls.config.workerPath);
		}
	}
	destroy() {
		if (this.workerContext) this.terminateWorker(), this.onWorkerMessage = this.onWorkerError = null;
		else {
			let e = this.transmuxer;
			e && (e.destroy(), this.transmuxer = null);
		}
		let e = this.observer;
		e && e.removeAllListeners(), this.frag = null, this.part = null, this.observer = null, this.hls = null;
	}
	push(e, t, n, r, i, a, o, s, c, l) {
		c.transmuxing.start = self.performance.now();
		let { instanceNo: u, transmuxer: d } = this, f = a ? a.start : i.start, p = i.decryptdata, m = this.frag, h = !m || i.cc !== m.cc, g = !m || c.level !== m.level, _ = m ? c.sn - m.sn : -1, v = this.part ? c.part - this.part.index : -1, y = _ === 0 && c.id > 1 && c.id === m?.stats.chunkCount, b = !g && (_ === 1 || _ === 0 && (v === 1 || y && v <= 0)), x = self.performance.now();
		(g || _ || i.stats.parsing.start === 0) && (i.stats.parsing.start = x), a && (v || !b) && (a.stats.parsing.start = x);
		let S = !(m && i.initSegment?.url === m.initSegment?.url), C = new _4(h, b, s, g, f, S);
		if (!b || h || S) {
			this.hls.logger.log(`[transmuxer-interface]: Starting new transmux session for ${i.type} sn: ${c.sn}${c.part > -1 ? " part: " + c.part : ""} ${this.id} playlist: ${c.level} id: ${c.id}
        discontinuity: ${h}
        trackSwitch: ${g}
        contiguous: ${b}
        accurateTimeOffset: ${s}
        timeOffset: ${f}
        initSegmentChange: ${S}`);
			let e = new g4(n, r, t, o, l);
			this.configureTransmuxer(e);
		}
		if (this.frag = i, this.part = a, this.workerContext) this.workerContext.worker.postMessage({
			instanceNo: u,
			cmd: "demux",
			data: e,
			decryptdata: p,
			chunkMeta: c,
			state: C
		}, e instanceof ArrayBuffer ? [e] : []);
		else if (d) {
			let t = d.push(e, p, c, C);
			h4(t) ? t.then((e) => {
				this.handleTransmuxComplete(e);
			}).catch((e) => {
				this.transmuxerError(e, c, "transmuxer-interface push error");
			}) : this.handleTransmuxComplete(t);
		}
	}
	flush(e) {
		e.transmuxing.start = self.performance.now();
		let { instanceNo: t, transmuxer: n } = this;
		if (this.workerContext) this.workerContext.worker.postMessage({
			instanceNo: t,
			cmd: "flush",
			chunkMeta: e
		});
		else if (n) {
			let t = n.flush(e);
			h4(t) ? t.then((t) => {
				this.handleFlushResult(t, e);
			}).catch((t) => {
				this.transmuxerError(t, e, "transmuxer-interface flush error");
			}) : this.handleFlushResult(t, e);
		}
	}
	transmuxerError(e, t, n) {
		this.hls && (this.error = e, this.hls.trigger(V.ERROR, {
			type: z.MEDIA_ERROR,
			details: B.FRAG_PARSING_ERROR,
			chunkMeta: t,
			frag: this.frag || void 0,
			part: this.part || void 0,
			fatal: !1,
			error: e,
			err: e,
			reason: n
		}));
	}
	handleFlushResult(e, t) {
		e.forEach((e) => {
			this.handleTransmuxComplete(e);
		}), this.onFlush(t);
	}
	configureTransmuxer(e) {
		let { instanceNo: t, transmuxer: n } = this;
		this.workerContext ? this.workerContext.worker.postMessage({
			instanceNo: t,
			cmd: "configure",
			config: e
		}) : n && n.configure(e);
	}
	handleTransmuxComplete(e) {
		e.chunkMeta.transmuxing.end = self.performance.now(), this.onTransmuxComplete(e);
	}
};
function n3() {
	return self.SourceBuffer || self.WebKitSourceBuffer;
}
function r3() {
	if (!di()) return !1;
	let e = n3();
	return !e || e.prototype && typeof e.prototype.appendBuffer == "function" && typeof e.prototype.remove == "function";
}
function i3() {
	if (!r3()) return !1;
	let e = di();
	return typeof e?.isTypeSupported == "function" && ([
		"avc1.42E01E,mp4a.40.2",
		"av01.0.01M.08",
		"vp09.00.50.08"
	].some((t) => e.isTypeSupported(rl(t, "video"))) || ["mp4a.40.2", "fLaC"].some((t) => e.isTypeSupported(rl(t, "audio"))));
}
function a3() {
	var e;
	let t = n3();
	return typeof (t == null || (e = t.prototype) == null ? void 0 : e.changeType) == "function";
}
var o3 = {
	DISABLED: 0,
	SWITCHING: 1,
	SWITCHED: 2
}, s3 = 100, c3 = class extends a_ {
	constructor(e, t, n) {
		super(e, t, n, "stream-controller", U.MAIN), this.audioCodecSwap = !1, this.level = -1, this._forceStartLoad = !1, this._hasEnoughToStart = !1, this.altAudio = o3.DISABLED, this.audioOnly = !1, this._couldBacktrack = !1, this._backtrackFragment = void 0, this.audioCodecSwitch = !1, this.videoBuffer = null, this.onMediaPlaying = () => {
			this.tick();
		}, this.onMediaSeeked = () => {
			let e = this.media, t = e ? e.currentTime : null;
			if (t === null || !R(t) || (this.log(`Media seeked to ${t}`), !this.getBufferedFrag(t))) return;
			let n = this.getFwdBufferInfoAtPos(e, t, U.MAIN, 0);
			!n || n.len === 0 ? this.log(`Main buffer empty at ${t} on "seeked" event: ${n && n.len}`) : this.tick();
		}, this.registerListeners();
	}
	registerListeners() {
		super.registerListeners();
		let { hls: e } = this;
		e.on(V.MANIFEST_PARSED, this.onManifestParsed, this), e.on(V.LEVEL_LOADING, this.onLevelLoading, this), e.on(V.LEVEL_LOADED, this.onLevelLoaded, this), e.on(V.FRAG_LOAD_EMERGENCY_ABORTED, this.onFragLoadEmergencyAborted, this), e.on(V.AUDIO_TRACK_SWITCHING, this.onAudioTrackSwitching, this), e.on(V.AUDIO_TRACK_SWITCHED, this.onAudioTrackSwitched, this), e.on(V.BUFFER_CREATED, this.onBufferCreated, this), e.on(V.BUFFER_FLUSHED, this.onBufferFlushed, this), e.on(V.LEVELS_UPDATED, this.onLevelsUpdated, this), e.on(V.FRAG_BUFFERED, this.onFragBuffered, this);
	}
	unregisterListeners() {
		super.unregisterListeners();
		let { hls: e } = this;
		e.off(V.MANIFEST_PARSED, this.onManifestParsed, this), e.off(V.LEVEL_LOADED, this.onLevelLoaded, this), e.off(V.FRAG_LOAD_EMERGENCY_ABORTED, this.onFragLoadEmergencyAborted, this), e.off(V.AUDIO_TRACK_SWITCHING, this.onAudioTrackSwitching, this), e.off(V.AUDIO_TRACK_SWITCHED, this.onAudioTrackSwitched, this), e.off(V.BUFFER_CREATED, this.onBufferCreated, this), e.off(V.BUFFER_FLUSHED, this.onBufferFlushed, this), e.off(V.LEVELS_UPDATED, this.onLevelsUpdated, this), e.off(V.FRAG_BUFFERED, this.onFragBuffered, this);
	}
	onHandlerDestroying() {
		this.onMediaPlaying = this.onMediaSeeked = null, this.unregisterListeners(), super.onHandlerDestroying();
	}
	startLoad(e, t) {
		if (this.levels) {
			let { lastCurrentTime: n, hls: r } = this;
			if (this.stopLoad(), this.setInterval(s3), this.level = -1, !this.startFragRequested) {
				let e = r.startLevel;
				e === -1 && (r.config.testBandwidth && this.levels.length > 1 ? (e = 0, this.bitrateTest = !0) : e = r.firstAutoLevel), r.nextLoadLevel = e, this.level = r.loadLevel, this._hasEnoughToStart = !!t;
			}
			n > 0 && e === -1 && !t && this.initPTS.length && (this.log(`Override startPosition with lastCurrentTime @${n}`), e = n), this.state = $.IDLE, this.nextLoadPosition = this.lastCurrentTime = e + this.timelineOffset, this.startPosition = t ? -1 : e, !t && !this.fragmentTracker.hasFragments(this.playlistType) && (this._hasEnoughToStart = this.startFragRequested = !1), this.tick();
		} else this._forceStartLoad = !0, this.state = $.STOPPED;
	}
	stopLoad() {
		this._forceStartLoad = !1, super.stopLoad();
	}
	doTick() {
		switch (this.state) {
			case $.WAITING_LEVEL: {
				let { levels: e, level: t } = this, n = e?.[t], r = n?.details;
				if (r && (!r.live || this.levelLastLoaded === n && !this.waitForLive(n))) {
					if (this.waitForCdnTuneIn(r)) break;
					this.state = $.IDLE;
					break;
				}
				this.hls.nextLoadLevel !== this.level && (this.state = $.IDLE);
				break;
			}
			case $.FRAG_LOADING_WAITING_RETRY: this.checkRetryDate();
		}
		this.state === $.IDLE && this.doTickIdle(), this.onTickEnd();
	}
	onTickEnd() {
		super.onTickEnd(), this.checkFragmentChanged();
	}
	doTickIdle() {
		let { hls: e, levelLastLoaded: t, levels: n, media: r } = this;
		if (t === null || !r && !this.primaryPrefetch && (this.startFragRequested || !e.config.startFragPrefetch) || this.altAudio && this.audioOnly) return;
		let i = this.buffering ? e.nextLoadLevel : e.loadLevel;
		if (!(n != null && n[i])) return;
		let a = n[i], o = this.getMainFwdBufferInfo();
		if (o === null) return;
		let s = this.getLevelDetails();
		if (s && this._streamEnded(o, s) && this.altAudio !== o3.SWITCHING) {
			let e = { type: this.targetBufferType() };
			this.hls.trigger(V.BUFFER_EOS, e), this.state = $.ENDED;
			return;
		}
		if (!this.buffering) return;
		e.loadLevel !== i && e.manualLevel === -1 && this.log(`Adapting to level ${i} from level ${this.level}`), this.level = e.nextLoadLevel = i;
		let c = a.details;
		if (!c || this.state === $.WAITING_LEVEL || this.waitForLive(a)) {
			this.level = i, this.state = $.WAITING_LEVEL, this.startFragRequested = !1;
			return;
		}
		let l = o.len, u = this.getMaxBufferLength(a.maxBitrate);
		if (l >= u) return;
		this.backtrackFragment && this.backtrackFragment.start > o.end && (this.backtrackFragment = void 0);
		let d = this.backtrackFragment ? this.backtrackFragment.start : o.end, f = this.getNextFragment(d, c);
		if (this.couldBacktrack && !this.fragPrevious && f && mn(f) && this.fragmentTracker.getState(f) !== mh.OK) {
			let e = (this.backtrackFragment ?? f).sn - c.startSN, t = c.fragments[e - 1];
			t && f.cc === t.cc && (f = t, this.fragmentTracker.removeFragment(t));
		} else this.backtrackFragment && o.len && (this.backtrackFragment = void 0);
		if (f && this.isLoopLoading(f, d)) {
			if (!f.gap) {
				let e = this.audioOnly && !this.altAudio ? W.AUDIO : W.VIDEO, t = (e === W.VIDEO ? this.videoBuffer : this.mediaBuffer) || this.media;
				t && this.afterBufferFlushed(t, e);
			}
			f = this.getNextFragmentLoopLoading(f, c, o, U.MAIN, u);
		}
		f && (this.exceedsMaxBuffer(o, u, f) || this.loadFragment(f, a, d));
	}
	loadFragment(e, t, n) {
		let r = this.fragmentTracker.getState(e);
		r === mh.NOT_LOADED || r === mh.PARTIAL ? this.bitrateTest ? (this.log(`Fragment ${e.sn} of level ${e.level} is being downloaded to test bitrate and will not be buffered`), this._loadBitrateTestFrag(e, t)) : super.loadFragment(e, t, n) : this.clearTrackerIfNeeded(e);
	}
	immediateLevelSwitch() {
		this.abortCurrentFrag(), this.flushMainBuffer(0, 1e400), this.altAudio !== o3.DISABLED && (this.getLevelDetails()?.fragmentStart || 0) > this.lastCurrentTime && super.flushMainBuffer(0, 1e400, "audio");
	}
	getBufferOutput() {
		return this.mediaBuffer && this.altAudio === o3.SWITCHED ? this.mediaBuffer : this.media;
	}
	checkFragmentChanged() {
		let e = this.fragPlaying;
		if (!this.checkFragPlaying()) return !1;
		let t = this.fragPlaying;
		if (t) {
			let n = t.level;
			this.hls.trigger(V.FRAG_CHANGED, {
				frag: t,
				previousFrag: e
			}), e?.level !== n && this.hls.trigger(V.LEVEL_SWITCHED, { level: n });
		}
		return !0;
	}
	get backtrackFragment() {
		return this._backtrackFragment;
	}
	set backtrackFragment(e) {
		this._backtrackFragment = e;
	}
	get couldBacktrack() {
		return this._couldBacktrack;
	}
	set couldBacktrack(e) {
		this._couldBacktrack = e;
	}
	abortCurrentFrag() {
		this.backtrackFragment = void 0, super.abortCurrentFrag();
	}
	flushMainBuffer(e, t) {
		super.flushMainBuffer(e, t, this.targetBufferType());
	}
	targetBufferType() {
		return this.altAudio === o3.SWITCHED && !this.audioOnly ? "video" : null;
	}
	onMediaAttached(e, t) {
		super.onMediaAttached(e, t);
		let n = t.media;
		gm(n, "playing", this.onMediaPlaying), gm(n, "seeked", this.onMediaSeeked);
	}
	onMediaDetaching(e, t) {
		let { media: n } = this;
		n && (Q(n, "playing", this.onMediaPlaying), Q(n, "seeked", this.onMediaSeeked)), this.videoBuffer = null, super.onMediaDetaching(e, t), t.transferMedia || (this._hasEnoughToStart = !1);
	}
	onManifestLoading() {
		super.onManifestLoading(), this.log("Trigger BUFFER_RESET"), this.hls.trigger(V.BUFFER_RESET, void 0), this.couldBacktrack = !1, this.backtrackFragment = void 0, this.altAudio = o3.DISABLED, this.audioOnly = !1;
	}
	onManifestParsed(e, t) {
		let n = !1, r = !1;
		for (let e = 0; e < t.levels.length; e++) {
			let i = t.levels[e].audioCodec;
			i && (n ||= i.indexOf("mp4a.40.2") !== -1, r ||= i.indexOf("mp4a.40.5") !== -1);
		}
		this.audioCodecSwitch = n && r && !a3(), this.audioCodecSwitch && this.log("Both AAC/HE-AAC audio found in levels; declaring level codec as HE-AAC"), this.levels = t.levels, this.startFragRequested = !1;
	}
	onLevelLoading(e, t) {
		let { levels: n } = this;
		if (!n || this.state !== $.IDLE) return;
		let r = t.levelInfo;
		(!r.details || r.details.live && (this.levelLastLoaded !== r || r.details.expired) || this.waitForCdnTuneIn(r.details)) && (this.state = $.WAITING_LEVEL);
	}
	onLevelLoaded(e, t) {
		var n;
		let { levels: r, startFragRequested: i } = this, a = t.level, o = t.details, s = o.totalduration;
		if (!r) {
			this.warn(`Levels were reset while loading level ${a}`);
			return;
		}
		this.log(`Level ${a} loaded [${o.startSN},${o.endSN}]${o.lastPartSn ? `[part-${o.lastPartSn}-${o.lastPartIndex}]` : ""}, cc [${o.startCC}, ${o.endCC}] duration:${s}`);
		let c = t.levelInfo, l = this.fragCurrent;
		l && (this.state === $.FRAG_LOADING || this.state === $.FRAG_LOADING_WAITING_RETRY) && l.level !== t.level && l.loader && this.abortCurrentFrag();
		let u = 0;
		if (o.live || (n = c.details) != null && n.live) {
			if (this.checkLiveUpdate(o), o.deltaUpdateFailed) return;
			u = this.alignPlaylists(o, c.details, this.levelLastLoaded?.details);
		}
		if (c.details = o, this.levelLastLoaded = c, i || this.setStartPosition(o, u), this.hls.trigger(V.LEVEL_UPDATED, {
			details: o,
			level: a
		}), this.state === $.WAITING_LEVEL) {
			if (this.waitForCdnTuneIn(o)) return;
			this.state = $.IDLE;
		}
		i && o.live && this.synchronizeToLiveEdge(o);
		for (let e in this.initPTS) {
			if (+e >= o.startCC) break;
			delete this.initPTS[e];
		}
		this.tick();
	}
	synchronizeToLiveEdge(e) {
		let { config: t, media: n } = this;
		if (!n) return;
		let r = this.hls.liveSyncPosition, i = this.playhead, a = e.fragmentStart, o = e.edge, s = i >= a - t.maxFragLookUpTolerance && i <= o;
		if (r !== null && n.duration > r && (i < r || !s)) {
			let a = t.liveMaxLatencyDuration === void 0 ? t.liveMaxLatencyDurationCount * e.targetduration : t.liveMaxLatencyDuration;
			if ((!s && n.readyState < 4 || i < o - a) && (this._hasEnoughToStart || (this.nextLoadPosition = r), n.readyState)) {
				if (this.warn(`Playback: ${i} is located too far from the end of live sliding playlist: ${o}, reset currentTime to : ${r}`), this.config.liveSyncMode === "buffered") {
					var c;
					let e = Z.bufferInfo(n, r, 0);
					if (!((c = e.buffered) != null && c.length) || e.start <= i) {
						n.currentTime = r;
						return;
					}
					let { nextStart: t } = Z.bufferedInfo(e.buffered, i, 0);
					t && (n.currentTime = t);
				} else n.currentTime = r;
			}
		}
	}
	_handleFragmentLoadProgress(e) {
		let t = e.frag, { part: n, payload: r } = e, { levels: i } = this;
		if (!i) {
			this.warn(`Levels were reset while fragment load was in progress. Fragment ${t.sn} of level ${t.level} will not be buffered`);
			return;
		}
		let a = i[t.level];
		if (!a) {
			this.warn(`Level ${t.level} not found on progress`);
			return;
		}
		let o = a.details;
		if (!o) {
			this.warn(`Dropping fragment ${t.sn} of level ${t.level} after level details were reset`), this.fragmentTracker.removeFragment(t);
			return;
		}
		let s = a.videoCodec, c = o.PTSKnown || !o.live, l = t.initSegment?.data, u = this._getAudioCodec(a), d = this.transmuxer = this.transmuxer || new t3(this.hls, U.MAIN, this._handleTransmuxComplete.bind(this), this._handleTransmuxerFlush.bind(this)), f = n ? n.index : -1, p = f !== -1, { decryptRange: m, byteRange: h } = dg(t, n, this.iframesOnly), g = new hg(t.level, t.sn, t.stats.chunkCount, h ? h.end - h.start : r.byteLength, f, p, t.duration, this.iframesOnly, m), _ = this.initPTS[t.cc];
		d.push(r, l, u, s, t, n, o.totalduration, c, g, _);
	}
	onAudioTrackSwitching(e, t) {
		let n = this.hls, r = this.altAudio !== o3.DISABLED;
		if (gu(t.url, n)) this.altAudio = o3.SWITCHING;
		else {
			if (this.mediaBuffer !== this.media) {
				this.log("Switching on main audio, use media.buffered to schedule main fragment loading"), this.mediaBuffer = this.media;
				let e = this.fragCurrent;
				e && (this.log("Switching to main audio track, cancel main fragment load"), e.abortRequests(), this.fragmentTracker.removeFragment(e)), this.resetTransmuxer(), this.resetLoadingState();
			} else this.audioOnly && this.resetTransmuxer();
			if (r) {
				this.altAudio = o3.DISABLED, this.fragmentTracker.removeAllFragments(), n.once(V.BUFFER_FLUSHED, () => {
					this.hls && this.hls.trigger(V.AUDIO_TRACK_SWITCHED, t);
				}), n.trigger(V.BUFFER_FLUSHING, {
					startOffset: 0,
					endOffset: 1e400,
					type: null
				});
				return;
			}
			n.trigger(V.AUDIO_TRACK_SWITCHED, t);
		}
	}
	onAudioTrackSwitched(e, t) {
		let n = gu(t.url, this.hls);
		if (n) {
			let e = this.videoBuffer;
			e && this.mediaBuffer !== e && (this.log("Switching on alternate audio, use video.buffered to schedule main fragment loading"), this.mediaBuffer = e);
		}
		this.altAudio = n ? o3.SWITCHED : o3.DISABLED, this.tick();
	}
	onBufferCreated(e, t) {
		let n = t.tracks, r, i, a = !1;
		for (let e in n) {
			let t = n[e];
			if (t.id === "main") {
				if (i = e, r = t, e === "video") {
					let t = n[e];
					t && (this.videoBuffer = t.buffer);
				}
			} else a = !0;
		}
		a && r ? (this.log(`Alternate track found, use ${i}.buffered to schedule main fragment loading`), this.mediaBuffer = r.buffer) : this.mediaBuffer = this.media;
	}
	onFragBuffered(e, t) {
		let { frag: n, part: r } = t, i = n.type === U.MAIN;
		if (i) {
			if (this.fragContextChanged(n)) {
				this.warn(`Fragment ${n.sn}${r ? " p: " + r.index : ""} of level ${n.level} finished buffering, but was aborted. state: ${this.state}`), this.state === $.PARSED && (this.state = $.IDLE);
				return;
			}
			let e = !1;
			if (mn(n) && (e = !!n.gap && !n.tagList.some((e) => e[0] === "GAP")), this.fragBufferedComplete(n, r), e) {
				n.stats.retry++;
				let e = this.levels?.[n.level];
				e && e.fragmentError++;
			}
		}
		let a = this.media;
		a && (!this._hasEnoughToStart && Z.getBuffered(a).length && (this.seekToStartPos(), this._hasEnoughToStart = !0), i && this.tick());
	}
	get hasEnoughToStart() {
		return this._hasEnoughToStart;
	}
	onError(e, t) {
		if (t.fatal) this.state = $.ERROR;
		else switch (t.details) {
			case B.FRAG_GAP:
			case B.FRAG_PARSING_ERROR:
			case B.FRAG_DECRYPT_ERROR:
			case B.FRAG_LOAD_ERROR:
			case B.FRAG_LOAD_TIMEOUT:
			case B.KEY_LOAD_ERROR:
			case B.KEY_LOAD_TIMEOUT:
				this.onFragmentOrKeyLoadError(U.MAIN, t);
				break;
			case B.LEVEL_LOAD_ERROR:
			case B.LEVEL_LOAD_TIMEOUT:
			case B.LEVEL_PARSING_ERROR:
				!t.levelRetry && this.state === $.WAITING_LEVEL && t.context?.type === H.LEVEL && (this.state = $.IDLE);
				break;
			case B.BUFFER_APPEND_NO_PROGRESS:
				if (t.parent !== "main") return;
				t.frag && (t.appendsWithoutProgress || 0) >= this.config.appendErrorMaxRetry && (this.warn(`Marking fragment ${t.frag.sn} of level ${t.frag.level} as a gap after ${t.appendsWithoutProgress} appends without buffered range growth, to prevent loop loading`), this.fragmentTracker.addAsGap(t.frag));
				break;
			case B.MEDIA_SOURCE_REQUIRES_RESET:
				this.onSourceBufferError(U.MAIN, t);
				break;
			case B.BUFFER_ADD_CODEC_ERROR:
			case B.BUFFER_APPEND_ERROR:
				if (t.parent !== "main") return;
				this.reduceLengthAndFlushBuffer(t) && this.resetLoadingState();
				break;
			case B.BUFFER_FULL_ERROR:
				if (t.parent !== "main") return;
				this.reduceLengthAndFlushBuffer(t) && (!this.config.interstitialsController && this.config.assetPlayerId ? this._hasEnoughToStart = !0 : this.flushMainBuffer(0, 1e400));
				break;
			case B.INTERNAL_EXCEPTION: this.recoverWorkerError(t);
		}
	}
	onFragLoadEmergencyAborted() {
		this.state = $.IDLE, this._hasEnoughToStart || (this.startFragRequested = !1, this.nextLoadPosition = this.lastCurrentTime), this.tickImmediate();
	}
	onBufferFlushed(e, { type: t }) {
		if (t !== W.AUDIO || !this.altAudio) {
			let e = (t === W.VIDEO ? this.videoBuffer : this.mediaBuffer) || this.media;
			e && (this.afterBufferFlushed(e, t), this.tick());
		}
	}
	onLevelsUpdated(e, t) {
		this.level > -1 && this.fragCurrent && (this.level = this.fragCurrent.level, this.level === -1 && this.resetWhenMissingContext(this.fragCurrent)), this.levels = t.levels;
	}
	swapAudioCodec() {
		this.audioCodecSwap = !this.audioCodecSwap;
	}
	seekToStartPos() {
		let { media: e } = this;
		if (!e) return;
		let t = e.currentTime, n = this.startPosition;
		if (n >= 0 && t < n) {
			if (e.seeking) {
				this.log(`could not seek to ${n}, already seeking at ${t}`);
				return;
			}
			let r = this.timelineOffset;
			r && n && (n += r);
			let i = this.getLevelDetails(), a = Z.getBuffered(e), o = a.length ? a.start(0) : 0, s = o - n, c = Math.max(this.config.maxBufferHole, this.config.maxFragLookUpTolerance);
			(this.config.startOnSegmentBoundary || s > 0 && (s < c || this.loadingParts && s < 2 * (i?.partTarget || 0))) && (this.log(`adjusting start position by ${s} to match buffer start`), n += s, this.startPosition = n), t < n && (this.log(`seek to target start position ${n} from current time ${t} buffer start ${o}`), e.currentTime = n);
		}
	}
	_getAudioCodec(e) {
		let t = this.config.defaultAudioCodec || e.audioCodec;
		return this.audioCodecSwap && t && (this.log("Swapping audio codec"), t = t.indexOf("mp4a.40.5") === -1 ? "mp4a.40.5" : "mp4a.40.2"), t;
	}
	_loadBitrateTestFrag(e, t) {
		e.bitrateTest = !0, this._doFragLoad(e, t).then((e) => {
			let { hls: n } = this, r = e?.frag;
			if (!r || this.fragContextChanged(r)) return;
			t.fragmentError = 0, this.state = $.IDLE, this.startFragRequested = !1, this.bitrateTest = !1;
			let i = r.stats;
			i.parsing.start = i.parsing.end = i.buffering.start = i.buffering.end = self.performance.now(), n.trigger(V.FRAG_LOADED, e), r.bitrateTest = !1;
		}).catch((t) => {
			this.state !== $.STOPPED && this.state !== $.ERROR && (this.warn(t), this.resetFragmentLoading(e));
		});
	}
	_handleTransmuxComplete(e) {
		let t = this.playlistType, { hls: n } = this, { remuxResult: r, chunkMeta: i } = e, a = this.getCurrentContext(i);
		if (!a) {
			this.resetWhenMissingContext(i);
			return;
		}
		let { frag: o, part: s, level: c } = a, { video: l, text: u, id3: d, initSegment: f } = r, { details: p } = c, m = this.altAudio ? void 0 : r.audio;
		if (this.fragContextChanged(o)) this.fragmentTracker.removeFragment(o);
		else {
			if (this.state = $.PARSING, f) {
				let e = f.tracks;
				if (e) {
					let r = o.initSegment || o;
					if (this.unhandledEncryptionError(f, o)) return;
					this._bufferInitSegment(c, e, r, i), n.trigger(V.FRAG_PARSING_INIT_SEGMENT, {
						frag: r,
						id: t,
						tracks: e
					});
				}
				let r = f.initPTS, a = f.timescale, s = this.initPTS[o.cc];
				if (R(r) && (!s || s.baseTime !== r || s.timescale !== a)) {
					let e = f.trackId;
					this.initPTS[o.cc] = {
						baseTime: r,
						timescale: a,
						trackId: e
					};
					let i = d2(this.initPTS);
					n.trigger(V.INIT_PTS_FOUND, {
						timestampOffsets: i,
						frag: o,
						id: t,
						initPTS: r,
						timescale: a,
						trackId: e
					});
				}
			}
			if (l && p) {
				m && l.type === "audiovideo" && this.logMuxedErr(o);
				let e = p.fragments[o.sn - 1 - p.startSN], t = o.sn === p.startSN, n = !e || o.cc > e.cc;
				if (r.independent !== !1) {
					let { startPTS: e, endPTS: r, startDTS: a, endDTS: c } = l;
					if (s) s.elementaryStreams[l.type] = {
						startPTS: e,
						endPTS: r,
						startDTS: a,
						endDTS: c
					};
					else if (l.firstKeyFrame && l.independent && i.id === 1 && !n && (this.couldBacktrack = !0), l.dropped && l.independent) {
						let i = this.getMainFwdBufferInfo(), a = (i ? i.end : this.getLoadPosition()) + this.config.maxBufferHole, s = l.firstKeyFramePTS ? l.firstKeyFramePTS : e;
						if (!t && a < s - this.config.maxBufferHole && !n) {
							this.backtrack(o);
							return;
						}
						n && (o.gap = !0), o.setElementaryStreamInfo(l.type, o.start, r, o.start, c, !0);
					} else t && e - (p.appliedTimelineOffset || 0) > h_ && (o.gap = !0);
					o.setElementaryStreamInfo(l.type, e, r, a, c), this.backtrackFragment &&= o, this.bufferFragmentData(l, o, s, i, t || n);
				} else if (t || n) o.gap = !0;
				else {
					this.backtrack(o);
					return;
				}
			}
			if (m) {
				let { startPTS: e, endPTS: t, startDTS: n, endDTS: r } = m;
				s && (s.elementaryStreams[W.AUDIO] = {
					startPTS: e,
					endPTS: t,
					startDTS: n,
					endDTS: r
				}), o.setElementaryStreamInfo(W.AUDIO, e, t, n, r), this.bufferFragmentData(m, o, s, i);
			}
			if (p && d != null && d.samples.length) {
				let e = {
					id: t,
					frag: o,
					details: p,
					samples: d.samples
				};
				n.trigger(V.FRAG_PARSING_METADATA, e);
			}
			if (p && u) {
				let e = {
					id: t,
					frag: o,
					details: p,
					samples: u.samples
				};
				n.trigger(V.FRAG_PARSING_USERDATA, e);
			}
		}
	}
	logMuxedErr(e) {
		this.warn(`${mn(e) ? "Media" : "Init"} segment with muxed audiovideo where only video expected: ${e.url}`);
	}
	_bufferInitSegment(e, t, n, r) {
		if (this.state !== $.PARSING) return;
		this.audioOnly = !!t.audio && !t.video, this.altAudio && !this.audioOnly && (delete t.audio, t.audiovideo && this.logMuxedErr(n));
		let { audio: i, video: a, audiovideo: o } = t;
		if (i) {
			let n = e.audioCodec, r = dl(i.codec, n);
			if (r === "mp4a" && (r = "mp4a.40.5"), this.audioCodecSwitch) {
				r &&= r.indexOf("mp4a.40.5") === -1 ? "mp4a.40.5" : "mp4a.40.2";
				let e = i.metadata;
				e && "channelCount" in e && (e.channelCount || 1) !== 1 && !hc() && (r = "mp4a.40.5");
			}
			r && r.indexOf("mp4a.40.5") !== -1 && gc() && i.container !== "audio/mpeg" && (r = "mp4a.40.2", this.log(`Android: force audio codec to ${r}`)), n && n !== r && this.log(`Swapping manifest audio codec "${n}" for "${r}"`), i.levelCodec = r, i.id = U.MAIN, this.log(`Init audio buffer, container:${i.container}, codecs[selected/level/parsed]=[${r || ""}/${n || ""}/${i.codec}]`), delete t.audiovideo;
		}
		if (a) {
			a.levelCodec = e.videoCodec, a.id = U.MAIN;
			let n = a.codec;
			if (n?.length === 4) switch (n) {
				case "hvc1":
				case "hev1":
					a.codec = "hvc1.1.6.L120.90";
					break;
				case "av01":
					a.codec = "av01.0.04M.08";
					break;
				case "avc1": a.codec = "avc1.42e01e";
			}
			this.log(`Init video buffer, container:${a.container}, codecs[level/parsed]=[${e.videoCodec || ""}/${n}]${a.codec === n ? "" : " parsed-corrected=" + a.codec}${a.supplemental ? " supplemental=" + a.supplemental : ""}`), delete t.audiovideo;
		}
		o && (this.iframesOnly && this.logMuxedErr(n), this.log(`Init audiovideo buffer, container:${o.container}, codecs[level/parsed]=[${e.codecs}/${o.codec}]`), delete t.video, delete t.audio);
		let s = Object.keys(t);
		if (s.length) {
			if (this.hls.trigger(V.BUFFER_CODECS, t), !this.hls) return;
			s.forEach((e) => {
				let i = t[e].initSegment;
				i != null && i.byteLength && this.hls.trigger(V.BUFFER_APPENDING, {
					type: e,
					data: i,
					frag: n,
					part: null,
					chunkMeta: r,
					parent: n.type
				});
			});
		}
		this.tickImmediate();
	}
	getMainFwdBufferInfo() {
		let e = this.getBufferOutput();
		return this.getFwdBufferInfo(e, U.MAIN);
	}
	get maxBufferLength() {
		let { levels: e, level: t } = this, n = e?.[t];
		return n ? this.getMaxBufferLength(n.maxBitrate) : this.config.maxBufferLength;
	}
	backtrack(e) {
		this.couldBacktrack = !0, this.backtrackFragment = e, this.resetTransmuxer(), this.flushBufferGap(e), this.fragmentTracker.removeFragment(e), this.fragPrevious = null, this.nextLoadPosition = e.start, this.state = $.IDLE;
	}
	get nextLevel() {
		let e = this.nextBufferedFrag;
		return e ? e.level : -1;
	}
	get currentFrag() {
		if (this.fragPlaying) return this.fragPlaying;
		let e = this.media?.currentTime || this.lastCurrentTime;
		return R(e) ? this.getAppendedFrag(e) : null;
	}
	get currentProgramDateTime() {
		let e = this.media?.currentTime || this.lastCurrentTime;
		if (R(e)) {
			let t = this.getLevelDetails(), n = this.currentFrag || (t ? nd(null, t.fragments, e) : null);
			if (n) {
				let t = n.programDateTime;
				if (t !== null) {
					let r = t + (e - n.start) * 1e3;
					return new Date(r);
				}
			}
		}
		return null;
	}
	get currentLevel() {
		let e = this.currentFrag;
		return e ? e.level : -1;
	}
	get nextBufferedFrag() {
		let e = this.currentFrag;
		return e ? this.followingBufferedFrag(e) : null;
	}
	get forceStartLoad() {
		return this._forceStartLoad;
	}
}, l3 = class {
	constructor() {
		this.requestTimeout = void 0, this.retryTimeout = void 0, this.retryDelay = 0, this.config = null, this.callbacks = null, this.context = null, this.stats = new fn();
	}
	destroy() {
		this.callbacks = this.context = this.config = null, this.abortInternal(), this.stats = null;
	}
	load(e, t, n) {
		let r = this.stats;
		if (r.loading.start) throw Error("Loader can only be used once.");
		r.loading.start = self.performance.now(), this.context = e, this.config = t, this.callbacks = n, this.loadInternal();
	}
	abort() {
		var e;
		this.abortInternal(), (e = this.callbacks) != null && e.onAbort && this.callbacks.onAbort(this.stats, this.context, this.getNetworkDetails());
	}
	loadtimeout() {
		if (!this.config) return;
		let e = this.config.loadPolicy.timeoutRetry;
		if (pr(e, this.stats.retry, !0)) this.retry(e);
		else {
			K.warn(`timeout while loading ${this.context?.url}`);
			let e = this.callbacks;
			e && (this.abortInternal(), e.onTimeout(this.stats, this.context, this.getNetworkDetails()));
		}
	}
	retry(e) {
		let { context: t, stats: n } = this;
		this.retryDelay = dr(e, n.retry), n.retry++, K.warn(`${status ? "HTTP Status " + status : "Timeout"} while loading ${t?.url}, retrying ${n.retry}/${e.maxNumRetry} in ${this.retryDelay}ms`), this.abortInternal(), this.resetInternalLoader(), self.clearTimeout(this.retryTimeout), this.retryTimeout = self.setTimeout(() => this.loadInternal(), this.retryDelay);
	}
}, u3 = class {
	constructor() {
		this.chunks = [], this.dataLength = 0;
	}
	push(e) {
		this.chunks.push(e), this.dataLength += e.length;
	}
	flush() {
		let { chunks: e, dataLength: t } = this, n;
		if (e.length) n = e.length === 1 ? e[0] : d3(e, t);
		else return /* @__PURE__ */ new Uint8Array();
		return this.reset(), n;
	}
	reset() {
		this.chunks.length = 0, this.dataLength = 0;
	}
};
function d3(e, t) {
	let n = new Uint8Array(t), r = 0;
	for (let t = 0; t < e.length; t++) {
		let i = e[t];
		n.set(i, r), r += i.length;
	}
	return n;
}
function f3() {
	if (self.fetch && self.AbortController && self.ReadableStream && self.Request) try {
		return new self.ReadableStream({}), !0;
	} catch {}
	return !1;
}
var p3 = /(\d+)-(\d+)\/(\d+)/, m3 = class extends l3 {
	constructor(e) {
		super(), this.fetchSetup = void 0, this.request = null, this.response = null, this.controller = null, this.fetchSetup = e.fetchSetup || _3;
	}
	destroy() {
		this.request = null, super.destroy(), this.response = null, this.controller = null, this.fetchSetup = null;
	}
	abortInternal() {
		self.clearTimeout(this.retryTimeout), this.controller && !this.stats.loading.end && (this.stats.aborted = !0, this.controller.abort());
	}
	getNetworkDetails() {
		return this.response;
	}
	resetInternalLoader() {
		this.response = null;
	}
	loadInternal() {
		let { config: e, context: t, stats: n } = this;
		if (!e || !t) return;
		n.loading.first = 0, n.loaded = 0, n.aborted = !1, this.controller = new self.AbortController();
		let r = h3(t, this.controller.signal), i = t.responseType === "arraybuffer", a = i ? "byteLength" : "length", { maxTimeToFirstByteMs: o, maxLoadTimeMs: s } = e.loadPolicy;
		this.request = this.fetchSetup(t, r), self.clearTimeout(this.requestTimeout), e.timeout = o && R(o) ? o : s, this.requestTimeout = self.setTimeout(() => {
			this.loadtimeout();
		}, e.timeout), (h4(this.request) ? this.request.then(self.fetch) : self.fetch(this.request)).then((r) => {
			this.response = r;
			let a = Math.max(self.performance.now(), n.loading.start);
			if (self.clearTimeout(this.requestTimeout), e.timeout = s, this.requestTimeout = self.setTimeout(() => {
				this.loadtimeout();
			}, s - (a - n.loading.start)), !r.ok) {
				let { status: e, statusText: t } = r;
				throw new e6(t || "fetch, bad network response", e, r);
			}
			n.loading.first = a, n.total = g3(r.headers) || n.total;
			let o = this.callbacks?.onProgress;
			return o && R(e.highWaterMark) ? this.loadProgressively(r, n, t, e.highWaterMark, o) : i ? r.arrayBuffer() : t.responseType === "json" ? r.json() : r.text();
		}).then((r) => {
			var i;
			let o = this.response;
			if (!o) throw Error("loader destroyed");
			self.clearTimeout(this.requestTimeout), n.loading.end = Math.max(self.performance.now(), n.loading.first);
			let s = r[a];
			s && (n.loaded = n.total = s);
			let c = {
				url: o.url,
				data: r,
				code: o.status
			}, l = this.callbacks?.onProgress;
			l && !R(e.highWaterMark) && l(n, t, r, o), (i = this.callbacks) == null || i.onSuccess(c, n, t, o);
		}).catch((r) => {
			if (self.clearTimeout(this.requestTimeout), n.aborted) return;
			let i = r && r.code || 0, a = r ? r.message : null, o = e.loadPolicy.errorRetry;
			if (pr(o, n.retry, !1, {
				url: t.url,
				data: void 0,
				code: i
			})) this.retry(o);
			else {
				var s;
				K.error(`${i} while loading ${t.url}`), (s = this.callbacks) == null || s.onError({
					code: i,
					text: a
				}, t, r ? r.details : null, n);
			}
		});
	}
	getCacheAge() {
		let e = null;
		if (this.response) {
			let t = this.response.headers.get("age");
			e = t ? parseFloat(t) : null;
		}
		return e;
	}
	getResponseHeader(e) {
		return this.response ? this.response.headers.get(e) : null;
	}
	loadProgressively(e, t, n, r = 0, i) {
		let a = new u3(), o = e.body.getReader(), s = () => o.read().then((o) => {
			if (o.done) return a.dataLength && i(t, n, a.flush().buffer, e), Promise.resolve(/* @__PURE__ */ new ArrayBuffer(0));
			let c = o.value, l = c.length;
			return t.loaded += l, l < r || a.dataLength ? (a.push(c), a.dataLength >= r && i(t, n, a.flush().buffer, e)) : i(t, n, c.buffer, e), s();
		}).catch(() => Promise.reject());
		return s();
	}
};
function h3(e, t) {
	let n = {
		method: "GET",
		mode: "cors",
		credentials: "same-origin",
		signal: t,
		headers: new self.Headers(G({}, e.headers))
	};
	return e.rangeEnd && n.headers.set("Range", "bytes=" + e.rangeStart + "-" + String(e.rangeEnd - 1)), n;
}
function g3(e) {
	let t = e.get("Content-Range");
	if (t) {
		let e = function(e) {
			let t = p3.exec(e);
			if (t) return parseInt(t[2]) - parseInt(t[1]) + 1;
		}(t);
		if (R(e)) return e;
	}
	let n = e.get("Content-Length");
	if (n) return parseInt(n);
}
function _3(e, t) {
	return new self.Request(e.url, t);
}
var e6 = class extends Error {
	constructor(e, t, n) {
		super(e), this.code = void 0, this.details = void 0, this.code = t, this.details = n;
	}
}, t6 = (e, t, n) => Math.max(t, Math.min(e, n)), n6 = /^age:\s*[\d.]+\s*$/im, r6 = class extends l3 {
	constructor(e) {
		super(), this.xhrSetup = void 0, this.loader = null, this.xhrSetup = e.xhrSetup || null;
	}
	destroy() {
		super.destroy(), this.loader = null, this.xhrSetup = null;
	}
	abortInternal() {
		let e = this.loader;
		self.clearTimeout(this.requestTimeout), self.clearTimeout(this.retryTimeout), e && (e.onreadystatechange = null, e.onprogress = null, e.readyState !== 4 && (this.stats.aborted = !0, e.abort()));
	}
	getNetworkDetails() {
		return this.loader;
	}
	resetInternalLoader() {
		this.loader = null;
	}
	loadInternal() {
		let { config: e, context: t } = this;
		if (!e || !t) return;
		let n = this.loader = new self.XMLHttpRequest(), r = this.stats;
		r.loading.first = 0, r.loaded = 0, r.aborted = !1;
		let i = this.xhrSetup;
		i ? Promise.resolve().then(() => {
			if (!(this.loader !== n || this.stats.aborted)) return i.call(this, n, t.url, t);
		}).catch((e) => {
			if (!(this.loader !== n || this.stats.aborted)) return n.open("GET", t.url, !0), i.call(this, n, t.url, t);
		}).then(() => {
			this.loader !== n || this.stats.aborted || this.openAndSendXhr(n, t, e);
		}).catch((e) => {
			var i;
			(i = this.callbacks) == null || i.onError({
				code: n.status,
				text: e.message
			}, t, n, r);
		}) : this.openAndSendXhr(n, t, e);
	}
	openAndSendXhr(e, t, n) {
		e.readyState || e.open("GET", t.url, !0);
		let r = t.headers, { maxTimeToFirstByteMs: i, maxLoadTimeMs: a } = n.loadPolicy;
		if (r) for (let t in r) e.setRequestHeader(t, r[t]);
		t.rangeEnd && e.setRequestHeader("Range", `bytes=${t.rangeStart}-${t.rangeEnd - 1}`), e.onreadystatechange = this.readystatechange.bind(this), e.onprogress = this.loadprogress.bind(this), e.responseType = t.responseType, self.clearTimeout(this.requestTimeout), n.timeout = i && R(i) ? i : a, this.requestTimeout = self.setTimeout(this.loadtimeout.bind(this), n.timeout), e.send();
	}
	readystatechange() {
		let { context: e, loader: t, stats: n } = this;
		if (!e || !t) return;
		let r = t.readyState, i = this.config;
		if (!n.aborted && r >= 2 && (n.loading.first === 0 && (n.loading.first = Math.max(self.performance.now(), n.loading.start), i.timeout !== i.loadPolicy.maxLoadTimeMs && (self.clearTimeout(this.requestTimeout), i.timeout = i.loadPolicy.maxLoadTimeMs, this.requestTimeout = self.setTimeout(this.loadtimeout.bind(this), i.loadPolicy.maxLoadTimeMs - (n.loading.first - n.loading.start)))), r === 4)) {
			self.clearTimeout(this.requestTimeout), t.onreadystatechange = null, t.onprogress = null;
			let r = t.status, s = t.responseType === "text" ? t.responseText : null;
			if (r >= 200 && r < 300) {
				let i = s ?? t.response;
				if (i != null) {
					var a;
					n.loading.end = Math.max(self.performance.now(), n.loading.first);
					let o = t.responseType === "arraybuffer" ? i.byteLength : i.length;
					n.loaded = n.total = o, n.bwEstimate = n.total * 8e3 / (n.loading.end - n.loading.first);
					let s = this.callbacks?.onProgress;
					s && s(n, e, i, t);
					let c = {
						url: t.responseURL,
						data: i,
						code: r
					};
					e.rangeEnd && o !== e.rangeEnd - e.rangeStart && K.warn(`Payload length ${o} does not match requested Range: bytes=${e.rangeStart}-${e.rangeEnd - 1}`), (a = this.callbacks) == null || a.onSuccess(c, n, e, t);
					return;
				}
			}
			let c = i.loadPolicy.errorRetry;
			if (pr(c, n.retry, !1, {
				url: e.url,
				data: void 0,
				code: r
			})) this.retry(c);
			else {
				var o;
				K.error(`${r} while loading ${e.url}`), (o = this.callbacks) == null || o.onError({
					code: r,
					text: t.statusText
				}, e, t, n);
			}
		}
	}
	loadprogress(e) {
		let t = this.stats;
		t.loaded = e.loaded, e.lengthComputable && (t.total = e.total);
	}
	getCacheAge() {
		let e = null;
		if (this.loader && n6.test(this.loader.getAllResponseHeaders())) {
			let t = this.loader.getResponseHeader("age");
			e = t ? parseFloat(t) : null;
		}
		return e;
	}
	getResponseHeader(e) {
		return this.loader && RegExp(`^${e}:\\s*[\\d.]+\\s*$`, "im").test(this.loader.getAllResponseHeaders()) ? this.loader.getResponseHeader(e) : null;
	}
}, i6 = {
	maxTimeToFirstByteMs: 8e3,
	maxLoadTimeMs: 2e4,
	timeoutRetry: null,
	errorRetry: null
}, a6 = ar(ar({
	autoStartLoad: !0,
	startPosition: -1,
	defaultAudioCodec: void 0,
	debug: !1,
	capLevelOnFPSDrop: !1,
	capLevelToPlayerSize: !1,
	ignoreDevicePixelRatio: !1,
	maxDevicePixelRatio: 1e400,
	preferManagedMediaSource: !1,
	initialLiveManifestSize: 1,
	maxBufferLength: 30,
	backBufferLength: 1e400,
	frontBufferFlushThreshold: 1e400,
	loopBackBufferFlush: void 0,
	startOnSegmentBoundary: !1,
	nextAudioTrackBufferFlushForwardOffset: .25,
	maxBufferSize: 6e7,
	maxFragLookUpTolerance: .25,
	maxBufferHole: .1,
	detectStallWithCurrentTimeMs: 1250,
	highBufferWatchdogPeriod: 2,
	nudgeOffset: .1,
	nudgeMaxRetry: 3,
	nudgeOnVideoHole: !0,
	skipBufferHolePadding: .1,
	liveSyncMode: "edge",
	liveSyncDurationCount: 3,
	liveSyncOnStallIncrease: 1,
	liveMaxLatencyDurationCount: 1e400,
	liveMaxUnchangedPlaylistRefresh: 1e400,
	liveSyncDuration: void 0,
	liveMaxLatencyDuration: void 0,
	maxLiveSyncPlaybackRate: 1,
	liveDurationInfinity: !1,
	liveBackBufferLength: null,
	maxMaxBufferLength: 600,
	enableWorker: !0,
	workerPath: null,
	enableSoftwareAES: !0,
	startLevel: void 0,
	startFragPrefetch: !1,
	fpsDroppedMonitoringPeriod: 5e3,
	fpsDroppedMonitoringThreshold: .2,
	appendErrorMaxRetry: 3,
	appendTimeout: 1e400,
	ignorePlaylistParsingErrors: !1,
	loader: r6,
	fLoader: void 0,
	pLoader: void 0,
	xhrSetup: void 0,
	licenseXhrSetup: void 0,
	licenseResponseCallback: void 0,
	stretchShortVideoTrack: !1,
	maxAudioFramesDrift: 1,
	forceKeyFrameOnDiscontinuity: !0,
	handleMpegTsVideoIntegrityErrors: "process",
	abrEwmaFastLive: 3,
	abrEwmaSlowLive: 9,
	abrEwmaFastVoD: 3,
	abrEwmaSlowVoD: 9,
	abrEwmaDefaultEstimate: 5e5,
	abrEwmaDefaultEstimateMax: 5e6,
	abrBandWidthFactor: .95,
	abrBandWidthUpFactor: .7,
	abrMaxWithRealBitrate: !1,
	abrSwitchInterval: 0,
	maxStarvationDelay: 4,
	maxLoadingDelay: 4,
	minAutoBitrate: 0,
	emeEnabled: !1,
	widevineLicenseUrl: void 0,
	drmSystems: {},
	drmSystemOptions: {},
	requestMediaKeySystemAccessFunc: null,
	requireKeySystemAccessOnStart: !1,
	reuseKeySessions: !1,
	testBandwidth: !0,
	progressive: !1,
	lowLatencyMode: !0,
	cmcd: void 0,
	enableDateRangeMetadataCues: !0,
	enableEmsgMetadataCues: !0,
	enableEmsgKLVMetadata: !1,
	enableID3MetadataCues: !0,
	emsgKLVSchemaUri: void 0,
	enableInterstitialPlayback: !1,
	interstitialAppendInPlace: !0,
	interstitialLiveLookAhead: 10,
	iframeCacheLimit: 2097152,
	useMediaCapabilities: !1,
	preserveManualLevelOnError: !1,
	errorPenaltyExpireMs: 0,
	certLoadPolicy: { default: i6 },
	keyLoadPolicy: { default: {
		maxTimeToFirstByteMs: 8e3,
		maxLoadTimeMs: 2e4,
		timeoutRetry: {
			maxNumRetry: 1,
			retryDelayMs: 1e3,
			maxRetryDelayMs: 2e4,
			backoff: "linear"
		},
		errorRetry: {
			maxNumRetry: 8,
			retryDelayMs: 1e3,
			maxRetryDelayMs: 2e4,
			backoff: "linear"
		}
	} },
	manifestLoadPolicy: { default: {
		maxTimeToFirstByteMs: 1e400,
		maxLoadTimeMs: 2e4,
		timeoutRetry: {
			maxNumRetry: 2,
			retryDelayMs: 0,
			maxRetryDelayMs: 0
		},
		errorRetry: {
			maxNumRetry: 1,
			retryDelayMs: 1e3,
			maxRetryDelayMs: 8e3
		}
	} },
	playlistLoadPolicy: { default: {
		maxTimeToFirstByteMs: 1e4,
		maxLoadTimeMs: 2e4,
		timeoutRetry: {
			maxNumRetry: 2,
			retryDelayMs: 0,
			maxRetryDelayMs: 0
		},
		errorRetry: {
			maxNumRetry: 2,
			retryDelayMs: 1e3,
			maxRetryDelayMs: 8e3
		}
	} },
	fragLoadPolicy: { default: {
		maxTimeToFirstByteMs: 1e4,
		maxLoadTimeMs: 12e4,
		timeoutRetry: {
			maxNumRetry: 4,
			retryDelayMs: 0,
			maxRetryDelayMs: 0
		},
		errorRetry: {
			maxNumRetry: 6,
			retryDelayMs: 1e3,
			maxRetryDelayMs: 8e3
		}
	} },
	steeringManifestLoadPolicy: { default: {
		maxTimeToFirstByteMs: 1e4,
		maxLoadTimeMs: 2e4,
		timeoutRetry: {
			maxNumRetry: 2,
			retryDelayMs: 0,
			maxRetryDelayMs: 0
		},
		errorRetry: {
			maxNumRetry: 1,
			retryDelayMs: 1e3,
			maxRetryDelayMs: 8e3
		}
	} },
	interstitialAssetListLoadPolicy: { default: i6 },
	manifestLoadingTimeOut: 1e4,
	manifestLoadingMaxRetry: 1,
	manifestLoadingRetryDelay: 1e3,
	manifestLoadingMaxRetryTimeout: 64e3,
	levelLoadingTimeOut: 1e4,
	levelLoadingMaxRetry: 4,
	levelLoadingRetryDelay: 1e3,
	levelLoadingMaxRetryTimeout: 64e3,
	fragLoadingTimeOut: 2e4,
	fragLoadingMaxRetry: 6,
	fragLoadingRetryDelay: 1e3,
	fragLoadingMaxRetryTimeout: 64e3,
	streamController: c3,
	abrController: _u,
	bufferController: oh,
	capLevelController: o_,
	errorController: ud,
	fpsController: d_,
	id3TrackController: p1,
	gapController: __,
	latencyController: m1
}, {
	cueHandler: ui,
	enableWebVTT: !1,
	enableIMSC1: !1,
	enableCEA708Captions: !1,
	captionsTextTrack1Label: "English",
	captionsTextTrack1LanguageCode: "en",
	captionsTextTrack2Label: "Spanish",
	captionsTextTrack2LanguageCode: "es",
	captionsTextTrack3Label: "Unknown CC",
	captionsTextTrack3LanguageCode: "",
	captionsTextTrack4Label: "Unknown CC",
	captionsTextTrack4LanguageCode: "",
	renderTextTracksNatively: !0
}), {}, {
	subtitleStreamController: void 0,
	subtitleTrackController: void 0,
	timelineController: void 0,
	audioStreamController: void 0,
	audioTrackController: void 0,
	emeController: void 0,
	cmcdController: void 0,
	contentSteeringController: c_,
	iframeController: void 0,
	interstitialsController: void 0
});
function o6(e, t, n) {
	if ((t.liveSyncDurationCount || t.liveMaxLatencyDurationCount) && (t.liveSyncDuration || t.liveMaxLatencyDuration)) throw Error("Illegal hls.js config: don't mix up liveSyncDurationCount/liveMaxLatencyDurationCount and liveSyncDuration/liveMaxLatencyDuration");
	if (t.liveMaxLatencyDurationCount !== void 0 && (t.liveSyncDurationCount === void 0 || t.liveMaxLatencyDurationCount <= t.liveSyncDurationCount)) throw Error("Illegal hls.js config: \"liveMaxLatencyDurationCount\" must be greater than \"liveSyncDurationCount\"");
	if (t.liveMaxLatencyDuration !== void 0 && (t.liveSyncDuration === void 0 || t.liveMaxLatencyDuration <= t.liveSyncDuration)) throw Error("Illegal hls.js config: \"liveMaxLatencyDuration\" must be greater than \"liveSyncDuration\"");
	if (t.liveMaxUnchangedPlaylistRefresh !== void 0) {
		let e = t.liveMaxUnchangedPlaylistRefresh, r = t6(e, 2, 1e400);
		r !== e && n.warn(`hls.js config: "liveMaxUnchangedPlaylistRefresh" clamped from ${e} to ${r}.`), t.liveMaxUnchangedPlaylistRefresh = r;
	}
	let r = s6(e), i = [
		"manifest",
		"level",
		"frag"
	], a = [
		"TimeOut",
		"MaxRetry",
		"RetryDelay",
		"MaxRetryTimeout"
	];
	return i.forEach((e) => {
		let i = `${e === "level" ? "playlist" : e}LoadPolicy`, o = t[i] === void 0, s = [];
		a.forEach((n) => {
			let a = `${e}Loading${n}`, c = t[a];
			if (c !== void 0 && o) {
				s.push(a);
				let e = r[i].default;
				switch (t[i] = { default: e }, n) {
					case "TimeOut":
						e.maxLoadTimeMs = c, e.maxTimeToFirstByteMs = c;
						break;
					case "MaxRetry":
						e.errorRetry.maxNumRetry = c, e.timeoutRetry.maxNumRetry = c;
						break;
					case "RetryDelay":
						e.errorRetry.retryDelayMs = c, e.timeoutRetry.retryDelayMs = c;
						break;
					case "MaxRetryTimeout": e.errorRetry.maxRetryDelayMs = c, e.timeoutRetry.maxRetryDelayMs = c;
				}
			}
		}), s.length && n.warn(`hls.js config: "${s.join("\", \"")}" setting(s) are deprecated, use "${i}": ${du(t[i])}`);
	}), ar(ar({}, r), t);
}
function s6(e) {
	return e && typeof e == "object" ? Array.isArray(e) ? e.map(s6) : Object.keys(e).reduce((t, n) => (t[n] = s6(e[n]), t), {}) : e;
}
function c6(e, t) {
	let n = e.loader;
	n !== m3 && n !== r6 ? (t.log("[config]: Custom loader detected, cannot enable progressive streaming"), e.progressive = !1) : f3() && (e.loader = m3, e.progressive = !0, e.enableSoftwareAES = !0, t.log("[config]: Progressive streaming enabled, using FetchLoader"));
}
var l6 = class extends pm {
	constructor(e, t) {
		super(e, "level-controller"), this._levels = [], this._firstLevel = -1, this._maxAutoLevel = -1, this._startLevel = void 0, this.currentLevel = null, this.currentLevelIndex = -1, this.manualLevelIndex = -1, this.steering = void 0, this.lastABRSwitchTime = -1, this._iframeVariants = [], this.onParsedComplete = void 0, this.steering = t, this._registerListeners();
	}
	_registerListeners() {
		let { hls: e } = this;
		e.on(V.MANIFEST_LOADING, this.onManifestLoading, this), e.on(V.MANIFEST_LOADED, this.onManifestLoaded, this), e.on(V.LEVEL_LOADED, this.onLevelLoaded, this), e.on(V.LEVELS_UPDATED, this.onLevelsUpdated, this), e.on(V.FRAG_BUFFERED, this.onFragBuffered, this), e.on(V.ERROR, this.onError, this);
	}
	_unregisterListeners() {
		let { hls: e } = this;
		e.off(V.MANIFEST_LOADING, this.onManifestLoading, this), e.off(V.MANIFEST_LOADED, this.onManifestLoaded, this), e.off(V.LEVEL_LOADED, this.onLevelLoaded, this), e.off(V.LEVELS_UPDATED, this.onLevelsUpdated, this), e.off(V.FRAG_BUFFERED, this.onFragBuffered, this), e.off(V.ERROR, this.onError, this);
	}
	destroy() {
		this._unregisterListeners(), this.steering = null, this.resetLevels(), super.destroy();
	}
	stopLoad() {
		this._levels.forEach((e) => {
			e.loadError = 0, e.fragmentError = 0;
		}), super.stopLoad();
	}
	resetLevels() {
		this._startLevel = void 0, this.manualLevelIndex = -1, this.currentLevelIndex = -1, this.currentLevel = null, this._levels = [], this._maxAutoLevel = -1, this._iframeVariants = [];
	}
	onManifestLoading(e, t) {
		this.resetLevels();
	}
	onManifestLoaded(e, t) {
		let n = this.hls.config.preferManagedMediaSource, r = [], i = {}, a = {}, o = !1, s = !1, c = !1, l = !1;
		t.levels.forEach((e) => {
			let t = e.attrs, u = f6(e, n), { audioCodec: d, videoCodec: f, imageCodec: p, width: m, height: h } = e;
			if (!u) {
				this.log(`Some or all CODECS not supported "${t.CODECS}"`);
				return;
			}
			o ||= !!(m && h), s ||= !!f, c ||= !!d, l ||= !!p;
			let { CODECS: g, "FRAME-RATE": _, "HDCP-LEVEL": v, "PATHWAY-ID": y, RESOLUTION: b, "VIDEO-RANGE": x } = t, S = `${y || "."}-${e.bitrate}-${b}-${_}-${g}-${x}-${v}`;
			if (!i[S]) {
				let t = this.createLevel(e);
				i[S] = t, a[S] = 1, r.push(t);
			} else if (i[S].uri !== e.url && !e.attrs["PATHWAY-ID"]) {
				let t = a[S] += 1;
				e.attrs["PATHWAY-ID"] = Array(t + 1).join(".");
				let n = this.createLevel(e);
				i[S] = n, r.push(n);
			} else e.iframes || (i[S].addGroupId("audio", t.AUDIO), i[S].addGroupId("text", t.SUBTITLES));
		}), this.filterAndSortMediaOptions(r, t, o, s, c, l);
	}
	createLevel(e) {
		let t = new ou(e), n = e.supplemental;
		if (n != null && n.videoCodec && !d6(n.videoCodec, this.hls.config.preferManagedMediaSource)) {
			let e = /* @__PURE__ */ Error(`SUPPLEMENTAL-CODECS not supported "${n.videoCodec}"`);
			this.log(e.message), t.supportedResult = li.getUnsupportedResult(e, []);
		}
		return t;
	}
	filterAndSortMediaOptions(e, t, n, r, i, a) {
		let o = [], s = [], c = e, l = t.stats?.parsing || {}, u = this.hls.config.preferManagedMediaSource;
		if ((n || r) && i && (c = c.filter(({ videoCodec: e, videoRange: t, width: n, height: r }) => (!!e || !!(n && r)) && nu(t))), r && a && (c = c.filter((e) => !e.imageCodec)), c.length === 0) {
			Promise.resolve().then(() => {
				if (this.hls) {
					let e = "no level with compatible codecs found in manifest", n = e;
					t.levels.length && (n = `one or more CODECS in variant not supported: ${du(t.levels.map((e) => e.attrs.CODECS).filter((e, t, n) => n.indexOf(e) === t))}`, this.warn(n), e += ` (${n})`);
					let r = Error(e);
					this.hls.trigger(V.ERROR, {
						type: z.MEDIA_ERROR,
						details: B.MANIFEST_INCOMPATIBLE_CODECS_ERROR,
						fatal: !0,
						url: t.url,
						error: r,
						reason: n
					});
				}
			}), l.end = performance.now();
			return;
		}
		t.audioTracks && (o = t.audioTracks.filter((e) => !e.audioCodec || u6(e.audioCodec, u)), p6(o)), t.subtitles && (s = t.subtitles, p6(s));
		let d = c.slice(0);
		c.sort((e, t) => {
			if (e.attrs["HDCP-LEVEL"] !== t.attrs["HDCP-LEVEL"]) return (e.attrs["HDCP-LEVEL"] || "") > (t.attrs["HDCP-LEVEL"] || "") ? 1 : -1;
			if (n && e.height !== t.height) return e.height - t.height;
			if (e.frameRate !== t.frameRate) return e.frameRate - t.frameRate;
			if (e.videoRange !== t.videoRange) return tu.indexOf(e.videoRange) - tu.indexOf(t.videoRange);
			if (e.videoCodec !== t.videoCodec) {
				let n = il(e.videoCodec), r = il(t.videoCodec);
				if (n !== r) return r - n;
			}
			if (e.uri === t.uri && e.codecSet !== t.codecSet) {
				let n = al(e.codecSet), r = al(t.codecSet);
				if (n !== r) return r - n;
			}
			return e.averageBitrate === t.averageBitrate ? 0 : e.averageBitrate - t.averageBitrate;
		});
		let f = d[0];
		if (this.steering && (c = this.steering.filterParsedLevels(c)).length !== d.length) {
			for (let e = 0; e < d.length; e++) if (d[e].pathwayId === c[0].pathwayId) {
				f = d[e];
				break;
			}
		}
		this._levels = c;
		for (let e = 0; e < c.length; e++) if (c[e] === f) {
			this._firstLevel = e;
			let t = f.bitrate, n = this.hls.bandwidthEstimate;
			if (this.log(`manifest loaded, ${c.length} level(s) found, first bitrate: ${t}`), this.hls.userConfig?.abrEwmaDefaultEstimate === void 0) {
				let e = Math.min(t, this.hls.config.abrEwmaDefaultEstimateMax);
				e > n && n === this.hls.abrEwmaDefaultEstimate && (this.hls.bandwidthEstimate = e);
			}
			break;
		}
		let p = t.iframeVariants.filter((e) => f6(e, u));
		this._iframeVariants = p;
		let m = i && !r, h = this.hls.config, g = !!(h.audioStreamController && h.audioTrackController), _ = {
			levels: c,
			audioTracks: o,
			subtitleTracks: s,
			iframeVariants: p,
			sessionData: t.sessionData,
			sessionKeys: t.sessionKeys,
			firstLevel: this._firstLevel,
			stats: t.stats,
			audio: i,
			video: r,
			altAudio: g && !m && o.some((e) => !!e.url)
		};
		l.end = performance.now(), this.hls.trigger(V.MANIFEST_PARSED, _);
	}
	get iframeVariants() {
		return this._iframeVariants.length === 0 ? null : this._iframeVariants;
	}
	get levels() {
		return this._levels.length === 0 ? null : this._levels;
	}
	get loadLevelObj() {
		return this.currentLevel;
	}
	get level() {
		return this.currentLevelIndex;
	}
	set level(e) {
		let t = this._levels;
		if (t.length === 0) return;
		if (e < 0 || e >= t.length) {
			let n = /* @__PURE__ */ Error("invalid level idx"), r = e < 0;
			if (this.hls.trigger(V.ERROR, {
				type: z.OTHER_ERROR,
				details: B.LEVEL_SWITCH_ERROR,
				level: e,
				fatal: r,
				error: n,
				reason: n.message
			}), r) return;
			e = Math.min(e, t.length - 1);
		}
		let n = this.currentLevelIndex, r = this.currentLevel, i = r ? r.attrs["PATHWAY-ID"] : void 0, a = t[e], o = a.attrs["PATHWAY-ID"];
		if (this.currentLevelIndex = e, this.currentLevel = a, n === e && r && i === o) return;
		this.log(`Switching to level ${e} (${a.height ? a.height + "p " : ""}${a.videoRange ? a.videoRange + " " : ""}${a.codecSet ? a.codecSet + " " : ""}@${a.bitrate})${o ? " with Pathway " + o : ""} from level ${n}${i ? " with Pathway " + i : ""}`);
		let s = {
			level: e,
			attrs: a.attrs,
			details: a.details,
			bitrate: a.bitrate,
			averageBitrate: a.averageBitrate,
			maxBitrate: a.maxBitrate,
			realBitrate: a.realBitrate,
			width: a.width,
			height: a.height,
			codecSet: a.codecSet,
			audioCodec: a.audioCodec,
			videoCodec: a.videoCodec,
			audioGroups: a.audioGroups,
			subtitleGroups: a.subtitleGroups,
			loaded: a.loaded,
			loadError: a.loadError,
			fragmentError: a.fragmentError,
			name: a.name,
			id: a.id,
			uri: a.uri,
			url: a.url,
			urlId: 0,
			audioGroupIds: a.audioGroupIds,
			textGroupIds: a.textGroupIds
		};
		this.hls.trigger(V.LEVEL_SWITCHING, s);
		let c = a.details;
		if (!c || c.live) {
			let e = this.switchParams(a.uri, r?.details, c);
			this.loadPlaylist(e);
		}
	}
	get manualLevel() {
		return this.manualLevelIndex;
	}
	set manualLevel(e) {
		this.manualLevelIndex = e, this._startLevel === void 0 && (this._startLevel = e), e !== -1 && (this.level = e);
	}
	get firstLevel() {
		return this._firstLevel;
	}
	set firstLevel(e) {
		this._firstLevel = e;
	}
	get startLevel() {
		if (this._startLevel === void 0) {
			let e = this.hls.config.startLevel;
			return e === void 0 ? this.hls.firstAutoLevel : e;
		}
		return this._startLevel;
	}
	set startLevel(e) {
		this._startLevel = e;
	}
	get pathways() {
		return this.steering ? this.steering.pathways() : [];
	}
	get pathwayPriority() {
		return this.steering ? this.steering.pathwayPriority : null;
	}
	set pathwayPriority(e) {
		if (this.steering) {
			let t = this.steering.pathways(), n = e.filter((e) => t.indexOf(e) !== -1);
			if (e.length < 1) {
				this.warn(`pathwayPriority ${e} should contain at least one pathway from list: ${t}`);
				return;
			}
			this.steering.pathwayPriority = n;
		}
	}
	onError(e, t) {
		!t.fatal && t.context && t.context.type === H.LEVEL && t.context.level === this.level && this.checkRetry(t);
	}
	onFragBuffered(e, { frag: t }) {
		if (t.type === U.MAIN) {
			let e = t.elementaryStreams;
			if (!Object.keys(e).some((t) => !!e[t])) return;
			let n = this._levels[t.level];
			n != null && n.loadError && (this.log(`Resetting level error count of ${n.loadError} on frag buffered`), n.loadError = 0);
		}
	}
	onLevelLoaded(e, t) {
		var n;
		let { level: r, details: i } = t, a = t.levelInfo;
		if (!a) {
			var o;
			this.warn(`Invalid level index ${r}`), (o = t.deliveryDirectives) != null && o.skip && (i.deltaUpdateFailed = !0);
		} else if (a === this.currentLevel || t.withoutMultiVariant) {
			a.fragmentError === 0 && (a.loadError = 0);
			let e = a.details;
			e === t.details && e.advanced && (e = void 0), this.playlistLoaded(r, t, e);
		} else (n = t.deliveryDirectives) != null && n.skip && (i.deltaUpdateFailed = !0);
	}
	loadPlaylist(e) {
		super.loadPlaylist(), this.shouldLoadPlaylist(this.currentLevel) && this.scheduleLoading(this.currentLevel, e);
	}
	loadingPlaylist(e, t) {
		super.loadingPlaylist(e, t);
		let n = this.getUrlWithDirectives(e.uri, t), r = this.currentLevelIndex, i = e.attrs["PATHWAY-ID"], a = e.details, o = a?.age;
		this.log(`Loading level index ${r}${t?.msn === void 0 ? "" : " at sn " + t.msn + " part " + t.part}${i ? " Pathway " + i : ""}${o && a.live ? " age " + o.toFixed(1) + (a.type && " " + a.type || "") : ""} ${n}`), this.hls.trigger(V.LEVEL_LOADING, {
			url: n,
			level: r,
			levelInfo: e,
			pathwayId: e.attrs["PATHWAY-ID"],
			id: 0,
			deliveryDirectives: t || null
		});
	}
	get nextLoadLevel() {
		return this.manualLevelIndex === -1 ? this.hls.nextAutoLevel : this.manualLevelIndex;
	}
	set nextLoadLevel(e) {
		let t = this.currentLevelIndex;
		if (this.manualLevelIndex === -1 && e !== t && e !== -1) {
			let n = this.hls.config.abrSwitchInterval;
			if (n > 0) {
				let r = performance.now(), i = r - this.lastABRSwitchTime, a = n * 1e3;
				if (this.lastABRSwitchTime > -1 && i < a) {
					this.warn(`Preventing ABR level switch: ${t} -> ${e} (${Math.round(i)}ms < ${a}ms / ${n}s)`);
					return;
				}
				this.lastABRSwitchTime = r, this.log(`Allowing ABR level switch: ${t} -> ${e} (${Math.round(i)}ms >= ${a}ms / ${n}s)`);
			}
		}
		this.level = e, this.manualLevelIndex === -1 && (this.hls.nextAutoLevel = e);
	}
	removeLevel(e) {
		var t;
		if (this._levels.length === 1) return;
		let n = this._levels.filter((t, n) => n !== e || (this.steering && this.steering.removeLevel(t), t === this.currentLevel && (this.currentLevel = null, this.currentLevelIndex = -1, t.details && t.details.fragments.forEach((e) => e.level = -1)), !1));
		um(n), this._levels = n, this.currentLevelIndex > -1 && (t = this.currentLevel) != null && t.details && (this.currentLevelIndex = this.currentLevel.details.fragments[0].level), this.manualLevelIndex > -1 && (this.manualLevelIndex = this.currentLevelIndex);
		let r = n.length - 1;
		this._firstLevel = Math.min(this._firstLevel, r), this._startLevel &&= Math.min(this._startLevel, r), this.hls.trigger(V.LEVELS_UPDATED, { levels: n });
	}
	onLevelsUpdated(e, { levels: t }) {
		this._levels = t;
	}
	checkMaxAutoUpdated() {
		let { autoLevelCapping: e, maxAutoLevel: t, maxHdcpLevel: n } = this.hls;
		this._maxAutoLevel !== t && (this._maxAutoLevel = t, this.hls.trigger(V.MAX_AUTO_LEVEL_UPDATED, {
			autoLevelCapping: e,
			levels: this.levels,
			maxAutoLevel: t,
			minAutoLevel: this.hls.minAutoLevel,
			maxHdcpLevel: n
		}));
	}
};
function u6(e, t) {
	return tl(e, "audio", t);
}
function d6(e, t) {
	return tl(e, "video", t);
}
function f6(e, t) {
	let { audioCodec: n, videoCodec: r } = e;
	n && (e.audioCodec = n = ll(n, t) || void 0), r &&= e.videoCodec = pl(r);
	let { unknownCodecs: i } = e;
	return !(i?.length || n && !u6(n, t) || r && !d6(r, t));
}
function p6(e) {
	let t = {};
	e.forEach((e) => {
		let n = e.groupId || "";
		e.id = t[n] = t[n] || 0, t[n]++;
	});
}
var m6 = class extends ei {
	constructor(e, t) {
		super("key-loader", t), this.config = void 0, this.keyLoaderInfo = {}, this.emeController = null, this.config = e;
	}
	abort(e) {
		for (let t in this.keyLoaderInfo) {
			let n = this.keyLoaderInfo[t].loader;
			if (n) {
				if (e && e !== n.context?.frag.type) return;
				n.abort();
			}
		}
	}
	destroy() {
		for (let e in this.keyLoaderInfo) {
			let t = this.keyLoaderInfo[e].loader;
			t && t.destroy();
		}
		this.emeController = null, this.keyLoaderInfo = {};
	}
	loadClear(e, t, n) {
		return this.emeController ? this.emeController.loadClear(e, t, n) : null;
	}
	load(e, t) {
		return !e.decryptdata && e.encrypted && this.emeController && this.config.emeEnabled ? this.emeController.selectKeySystemFormat(e).then((n) => this.loadInternal(e, t, n)) : this.loadInternal(e, t);
	}
	loadInternal(e, t, n) {
		let r = e.decryptdata;
		if (!r) {
			let t = /* @__PURE__ */ Error(n ? `Expected frag.decryptdata to be defined after setting format ${n}` : `Missing decryption data on fragment in onKeyLoading (emeEnabled with controller: ${this.emeController && this.config.emeEnabled})`);
			return Promise.reject(h6(e, B.KEY_LOAD_ERROR, t));
		}
		let i = e;
		switch (r.method) {
			case "SAMPLE-AES":
			case "SAMPLE-AES-CENC":
			case "SAMPLE-AES-CTR": return r.keyFormat === "identity" ? this.loadKeyHTTP(i) : t ? t.then(() => this.loadKeyEME(i)) : this.loadKeyEME(i);
			case "AES-128":
			case "AES-256":
			case "AES-256-CTR": return this.loadKeyHTTP(i);
			default: return Promise.reject(h6(e, B.KEY_LOAD_ERROR, /* @__PURE__ */ Error(`Key supplied with unsupported METHOD: "${r.method}"`)));
		}
	}
	loadKeyEME(e) {
		if (this.emeController && this.config.emeEnabled) {
			var t;
			if (!e.decryptdata.keyId && (t = e.initSegment) != null && t.data) {
				let t = ls(e.initSegment.data);
				if (t.length) {
					let n = t[0], r = e.decryptdata.uri;
					if (n.some((e) => e !== 0)) this.log(`Using keyId found in init segment ${ao(n)} keyUri: ${r}`), df.setKeyIdForUri(r, n);
					else {
						let e = df.addKeyIdForUri(r);
						this.log(`Patching empty keyId with ${ao(e)} keyUri: ${r}`), n = e;
					}
					e.decryptdata.keyId = n;
				}
			}
			return this.emeController.loadKey(e).then(() => ({
				frag: e,
				keyInfo: { decryptdata: e.decryptdata }
			}));
		}
		return Promise.reject(h6(e, B.KEY_LOAD_ERROR, /* @__PURE__ */ Error(`emeEnabled with controller: ${this.emeController && this.config.emeEnabled})`)));
	}
	loadKeyHTTP(e) {
		let t = e.decryptdata, n = t.uri;
		if (!n) return Promise.reject(h6(e, B.KEY_LOAD_ERROR, /* @__PURE__ */ Error(`Invalid key URI: "${n}"`)));
		let r = this.keyLoaderInfo[n];
		if (r) {
			if (r.decryptdata.key) return t.key = r.decryptdata.key, r.keyLoadPromise = null, Promise.resolve({
				frag: e,
				keyInfo: r
			});
			if (r.keyLoadPromise) return r.keyLoadPromise.then((n) => (t.key = r.decryptdata.key, ar(ar({}, n), {}, { frag: e })));
		}
		this.log(`Loading${t.keyId ? " keyId: " + ao(t.keyId) : ""} URI: ${t.uri} from ${e.type} ${e.level}`);
		let i = this.config, a = new i.loader(i);
		e.keyLoader = a;
		let o = this.keyLoaderInfo[n] = {
			decryptdata: t,
			keyLoadPromise: null,
			loader: a
		};
		return o.keyLoadPromise = new Promise((t, r) => {
			let s = {
				type: H.KEY,
				keyInfo: o,
				frag: e,
				responseType: "arraybuffer",
				url: n
			}, c = i.keyLoadPolicy.default, l = {
				loadPolicy: c,
				timeout: c.maxLoadTimeMs,
				maxRetry: 0,
				retryDelay: 0,
				maxRetryDelay: 0
			};
			a.load(s, l, {
				onSuccess: (e, n, i, a) => {
					let { frag: o, keyInfo: s, url: c } = i;
					if (!o.decryptdata || s !== this.keyLoaderInfo[c]) return this.resetLoader(i), r(h6(o, B.KEY_LOAD_ERROR, /* @__PURE__ */ Error("after key load, decryptdata unset or changed"), a));
					s.decryptdata.key = o.decryptdata.key = new Uint8Array(e.data), o.keyLoader = s.loader = s.keyLoadPromise = null, t({
						frag: o,
						keyInfo: s
					});
				},
				onError: (t, i, a, o) => {
					this.resetLoader(i), r(h6(e, B.KEY_LOAD_ERROR, /* @__PURE__ */ Error(`HTTP Error ${t.code} loading key ${t.text}`), a, ar({
						url: n,
						data: void 0
					}, t)));
				},
				onTimeout: (t, n, i) => {
					this.resetLoader(n), r(h6(e, B.KEY_LOAD_TIMEOUT, /* @__PURE__ */ Error("key loading timed out"), i));
				},
				onAbort: (t, n, i) => {
					this.resetLoader(n), r(h6(e, B.INTERNAL_ABORTED, /* @__PURE__ */ Error("key loading aborted"), i));
				}
			});
		});
	}
	resetLoader(e) {
		let { frag: t, keyInfo: n, url: r } = e, i = n.loader;
		t.keyLoader === i && (t.keyLoader = n.loader = n.keyLoadPromise = null), delete this.keyLoaderInfo[r], i && i.destroy();
	}
};
function h6(e, t = B.KEY_LOAD_ERROR, n, r, i) {
	return new pg({
		type: z.NETWORK_ERROR,
		details: t,
		fatal: !1,
		frag: e,
		response: i,
		error: n,
		networkDetails: r || null
	});
}
function g6(e) {
	let { type: t } = e;
	switch (t) {
		case H.AUDIO_TRACK: return U.AUDIO;
		case H.SUBTITLE_TRACK: return U.SUBTITLE;
		default: return U.MAIN;
	}
}
function _6(e, t) {
	let n = e.url;
	return (n === void 0 || n.indexOf("data:") === 0) && (n = t.url), n;
}
var eb = class {
	constructor(e) {
		this.hls = void 0, this.loaders = Object.create(null), this.variableList = null, this.onManifestLoaded = this.checkAutostartLoad, this.hls = e, this.registerListeners();
	}
	startLoad(e) {}
	stopLoad() {
		this.destroyInternalLoaders();
	}
	registerListeners() {
		let { hls: e } = this;
		e.on(V.MANIFEST_LOADING, this.onManifestLoading, this), e.on(V.LEVEL_LOADING, this.onLevelLoading, this), e.on(V.AUDIO_TRACK_LOADING, this.onAudioTrackLoading, this), e.on(V.SUBTITLE_TRACK_LOADING, this.onSubtitleTrackLoading, this), e.on(V.LEVELS_UPDATED, this.onLevelsUpdated, this);
	}
	unregisterListeners() {
		let { hls: e } = this;
		e.off(V.MANIFEST_LOADING, this.onManifestLoading, this), e.off(V.LEVEL_LOADING, this.onLevelLoading, this), e.off(V.AUDIO_TRACK_LOADING, this.onAudioTrackLoading, this), e.off(V.SUBTITLE_TRACK_LOADING, this.onSubtitleTrackLoading, this), e.off(V.LEVELS_UPDATED, this.onLevelsUpdated, this);
	}
	createInternalLoader(e) {
		let t = this.hls.config, n = t.pLoader, r = t.loader, i = new (n || r)(t);
		return this.loaders[e.type] = i, i;
	}
	getInternalLoader(e) {
		return this.loaders[e.type];
	}
	resetInternalLoader(e) {
		this.loaders[e] && delete this.loaders[e];
	}
	destroyInternalLoaders() {
		for (let e in this.loaders) {
			let t = this.loaders[e];
			t && t.destroy(), this.resetInternalLoader(e);
		}
	}
	destroy() {
		this.variableList = null, this.unregisterListeners(), this.destroyInternalLoaders();
	}
	onManifestLoading(e, t) {
		let { url: n } = t;
		this.variableList = null, this.load({
			id: null,
			level: 0,
			responseType: "text",
			type: H.MANIFEST,
			url: n,
			deliveryDirectives: null,
			levelOrTrack: null
		});
	}
	onLevelLoading(e, t) {
		let { id: n, level: r, pathwayId: i, url: a, deliveryDirectives: o, levelInfo: s } = t;
		this.load({
			id: n,
			level: r,
			pathwayId: i,
			responseType: "text",
			type: H.LEVEL,
			url: a,
			deliveryDirectives: o,
			levelOrTrack: s
		});
	}
	onAudioTrackLoading(e, t) {
		let { id: n, groupId: r, url: i, deliveryDirectives: a, track: o } = t;
		this.load({
			id: n,
			groupId: r,
			level: null,
			responseType: "text",
			type: H.AUDIO_TRACK,
			url: i,
			deliveryDirectives: a,
			levelOrTrack: o
		});
	}
	onSubtitleTrackLoading(e, t) {
		let { id: n, groupId: r, url: i, deliveryDirectives: a, track: o } = t;
		this.load({
			id: n,
			groupId: r,
			level: null,
			responseType: "text",
			type: H.SUBTITLE_TRACK,
			url: i,
			deliveryDirectives: a,
			levelOrTrack: o
		});
	}
	onLevelsUpdated(e, t) {
		let n = this.loaders[H.LEVEL];
		if (n) {
			let e = n.context;
			e && !t.levels.some((t) => t === e.levelOrTrack) && (n.abort(), delete this.loaders[H.LEVEL]);
		}
	}
	load(e) {
		let t = this.hls.config, n = this.getInternalLoader(e), r;
		if (n) {
			let t = this.hls.logger, r = n.context;
			if (r?.levelOrTrack === e.levelOrTrack && (r.url === e.url || r.deliveryDirectives && !e.deliveryDirectives)) {
				r.url === e.url ? t.log(`[playlist-loader]: ignore ${e.url} ongoing request`) : t.log(`[playlist-loader]: ignore ${e.url} in favor of ${r.url}`);
				return;
			}
			t.log(`[playlist-loader]: aborting previous loader for type: ${e.type}`), n.abort();
		}
		if (r = e.type === H.MANIFEST ? t.manifestLoadPolicy.default : G({}, t.playlistLoadPolicy.default, {
			timeoutRetry: null,
			errorRetry: null
		}), n = this.createInternalLoader(e), R(e.deliveryDirectives?.part)) {
			let t;
			if (e.type === H.LEVEL && e.level !== null ? t = this.hls.levels[e.level].details : e.type === H.AUDIO_TRACK && e.id !== null ? t = this.hls.audioTracks[e.id].details : e.type === H.SUBTITLE_TRACK && e.id !== null && (t = this.hls.subtitleTracks[e.id].details), t) {
				let e = t.partTarget, n = t.targetduration;
				if (e && n) {
					let t = Math.max(e * 3, n * .8) * 1e3;
					r = G({}, r, {
						maxTimeToFirstByteMs: Math.min(t, r.maxTimeToFirstByteMs),
						maxLoadTimeMs: Math.min(t, r.maxTimeToFirstByteMs)
					});
				}
			}
		}
		let i = r.errorRetry || r.timeoutRetry || {}, a = {
			loadPolicy: r,
			timeout: r.maxLoadTimeMs,
			maxRetry: i.maxNumRetry || 0,
			retryDelay: i.retryDelayMs || 0,
			maxRetryDelay: i.maxRetryDelayMs || 0
		};
		n.load(e, a, {
			onSuccess: (e, t, n, r) => {
				let i = this.getInternalLoader(n);
				this.resetInternalLoader(n.type);
				let a = e.data;
				t.parsing.start = performance.now(), ep.isMediaPlaylist(a) || n.type !== H.MANIFEST ? this.handleTrackOrLevelPlaylist(e, t, n, r || null, i) : this.handleMasterPlaylist(e, t, n, r);
			},
			onError: (e, t, n, r) => {
				this.handleNetworkError(t, n, !1, e, r);
			},
			onTimeout: (e, t, n) => {
				this.handleNetworkError(t, n, !0, void 0, e);
			}
		});
	}
	checkAutostartLoad() {
		if (!this.hls) return;
		let { config: { autoStartLoad: e, startPosition: t }, forceStartLoad: n } = this.hls;
		(e || n) && (this.hls.logger.log(`${e ? "auto" : "force"} startLoad with configured startPosition ${t}`), this.hls.startLoad(t));
	}
	handleMasterPlaylist(e, t, n, r) {
		let i = this.hls, a = e.data, o = _6(e, n), s = ep.parseMasterPlaylist(a, o);
		if (s.playlistParsingError) {
			t.parsing.end = performance.now(), this.handleManifestParsingError(e, n, s.playlistParsingError, r, t);
			return;
		}
		let { contentSteering: c, levels: l, iframeVariants: u, sessionData: d, sessionKeys: f, startTimeOffset: p, variableList: m } = s;
		this.variableList = m, l.forEach((e) => {
			let { unknownCodecs: t } = e;
			if (t) {
				let { preferManagedMediaSource: n } = this.hls.config, { audioCodec: r, videoCodec: i } = e;
				for (let a = t.length; a--;) {
					let o = t[a];
					tl(o, "audio", n) ? (e.audioCodec = r = r ? `${r},${o}` : o, _c.audio[r.substring(0, 4)] = 2, t.splice(a, 1)) : tl(o, "video", n) && (e.videoCodec = i = i ? `${i},${o}` : o, _c.video[i.substring(0, 4)] = 2, t.splice(a, 1));
				}
			}
		});
		let { AUDIO: h = [], SUBTITLES: g, "CLOSED-CAPTIONS": _ } = ep.parseMasterPlaylistMedia(a, o, s);
		h.length && !h.some((e) => !e.url) && l[0].audioCodec && !l[0].attrs.AUDIO && (this.hls.logger.log("[playlist-loader]: audio codec signaled in quality level, but no embedded audio track signaled, create one"), h.unshift({
			type: "main",
			name: "main",
			groupId: "main",
			default: !1,
			autoselect: !1,
			forced: !1,
			id: -1,
			attrs: new X({}),
			bitrate: 0,
			url: ""
		})), i.trigger(V.MANIFEST_LOADED, {
			levels: l,
			audioTracks: h,
			subtitles: g,
			iframeVariants: u,
			captions: _,
			contentSteering: c,
			url: o,
			stats: t,
			networkDetails: r,
			sessionData: d,
			sessionKeys: f,
			startTimeOffset: p,
			variableList: m
		});
	}
	handleTrackOrLevelPlaylist(e, t, n, r, i) {
		let a = this.hls, { id: o, level: s, type: c } = n, l = _6(e, n), u = R(s) ? s : R(o) ? o : 0, d = g6(n), f = ep.parseLevelPlaylist(e.data, l, u, d, 0, this.variableList);
		if (c === H.MANIFEST) {
			let e = {
				attrs: new X({}),
				bitrate: 0,
				details: f,
				name: "",
				url: l
			};
			f.requestScheduled = t.loading.start + om(f, 0), a.trigger(V.MANIFEST_LOADED, {
				levels: [e],
				audioTracks: [],
				iframeVariants: [],
				url: l,
				stats: t,
				networkDetails: r,
				sessionData: null,
				sessionKeys: null,
				contentSteering: null,
				startTimeOffset: null,
				variableList: null
			});
		}
		t.parsing.end = performance.now(), n.levelDetails = f, this.handlePlaylistLoaded(f, e, t, n, r, i);
	}
	handleManifestParsingError(e, t, n, r, i) {
		this.hls.trigger(V.ERROR, {
			type: z.NETWORK_ERROR,
			details: B.MANIFEST_PARSING_ERROR,
			fatal: t.type === H.MANIFEST,
			url: e.url,
			err: n,
			error: n,
			reason: n.message,
			response: e,
			context: t,
			networkDetails: r,
			stats: i
		});
	}
	handleNetworkError(e, t, n = !1, r, i) {
		let a = `A network ${n ? "timeout" : "error" + (r ? " (status " + r.code + ")" : "")} occurred while loading ${e.type}`;
		e.type === H.LEVEL ? a += `: ${e.level} id: ${e.id}` : (e.type === H.AUDIO_TRACK || e.type === H.SUBTITLE_TRACK) && (a += ` id: ${e.id} group-id: "${e.groupId}"`);
		let o = Error(a);
		this.hls.logger.warn(`[playlist-loader]: ${a}`);
		let s = B.UNKNOWN, c = !1, l = this.getInternalLoader(e);
		switch (e.type) {
			case H.MANIFEST:
				s = n ? B.MANIFEST_LOAD_TIMEOUT : B.MANIFEST_LOAD_ERROR, c = !0;
				break;
			case H.LEVEL:
				s = n ? B.LEVEL_LOAD_TIMEOUT : B.LEVEL_LOAD_ERROR, c = !1;
				break;
			case H.AUDIO_TRACK:
				s = n ? B.AUDIO_TRACK_LOAD_TIMEOUT : B.AUDIO_TRACK_LOAD_ERROR, c = !1;
				break;
			case H.SUBTITLE_TRACK: s = n ? B.SUBTITLE_TRACK_LOAD_TIMEOUT : B.SUBTITLE_LOAD_ERROR, c = !1;
		}
		l && this.resetInternalLoader(e.type);
		let u = {
			type: z.NETWORK_ERROR,
			details: s,
			fatal: c,
			url: e.url,
			loader: l,
			context: e,
			error: o,
			networkDetails: t,
			stats: i
		};
		if (r) {
			let n = e.url;
			t && "url" in t && (n = t.url), u.response = ar({
				url: n,
				data: void 0
			}, r);
		}
		this.hls.trigger(V.ERROR, u);
	}
	handlePlaylistLoaded(e, t, n, r, i, a) {
		let o = this.hls, { type: s, level: c, levelOrTrack: l, id: u, groupId: d, deliveryDirectives: f } = r, p = _6(t, r), m = g6(r), h = typeof r.level == "number" && m === U.MAIN ? c : void 0, g = e.playlistParsingError;
		if (g) {
			if (this.hls.logger.warn(`${g} ${e.url}`), !o.config.ignorePlaylistParsingErrors) {
				o.trigger(V.ERROR, {
					type: z.NETWORK_ERROR,
					details: B.LEVEL_PARSING_ERROR,
					fatal: !1,
					url: p,
					error: g,
					reason: g.message,
					response: t,
					context: r,
					level: h,
					parent: m,
					networkDetails: i,
					stats: n
				});
				return;
			}
			e.playlistParsingError = null;
		}
		if (e.fragments.length) switch (e.live && a && (a.getCacheAge && (e.ageHeader = a.getCacheAge() || 0), !a.getCacheAge || isNaN(e.ageHeader)) && (e.ageHeader = 0), s) {
			case H.MANIFEST:
			case H.LEVEL:
				if (h) {
					if (!l) h = 0;
					else if (l !== o.levels[h]) {
						let e = o.levels.indexOf(l);
						e > -1 && (h = e);
					}
				}
				o.trigger(V.LEVEL_LOADED, {
					details: e,
					levelInfo: l || o.levels[0],
					level: h || 0,
					id: u || 0,
					stats: n,
					networkDetails: i,
					deliveryDirectives: f,
					withoutMultiVariant: s === H.MANIFEST,
					context: r
				});
				break;
			case H.AUDIO_TRACK:
				o.trigger(V.AUDIO_TRACK_LOADED, {
					details: e,
					track: l,
					id: u || 0,
					groupId: d || "",
					stats: n,
					networkDetails: i,
					deliveryDirectives: f,
					context: r
				});
				break;
			case H.SUBTITLE_TRACK: o.trigger(V.SUBTITLE_TRACK_LOADED, {
				details: e,
				track: l,
				id: u || 0,
				groupId: d || "",
				stats: n,
				networkDetails: i,
				deliveryDirectives: f,
				context: r
			});
		}
		else {
			let a = e.playlistParsingError = /* @__PURE__ */ Error("No Segments found in Playlist");
			o.trigger(V.ERROR, {
				type: z.NETWORK_ERROR,
				details: B.LEVEL_EMPTY_ERROR,
				fatal: !1,
				url: p,
				error: a,
				reason: a.message,
				response: t,
				context: r,
				level: h,
				parent: m,
				networkDetails: i,
				stats: n
			});
		}
	}
}, tb = class e {
	static get version() {
		return h1;
	}
	static isMSESupported() {
		return r3();
	}
	static isSupported() {
		return i3();
	}
	static getMediaSource() {
		return di();
	}
	static get Events() {
		return V;
	}
	static get MetadataSchema() {
		return i1;
	}
	static get ErrorTypes() {
		return z;
	}
	static get ErrorDetails() {
		return B;
	}
	static get DefaultConfig() {
		return e.defaultConfig ? e.defaultConfig : a6;
	}
	static set DefaultConfig(t) {
		e.defaultConfig = t;
	}
	constructor(t = {}) {
		this.config = void 0, this.userConfig = void 0, this.logger = void 0, this._url = null, this.streamController = void 0, this.coreComponents = void 0, this.networkControllers = void 0, this._emitter = new m_(), this._autoLevelCapping = -1, this._maxHdcpLevel = null, this.abrController = void 0, this.bufferController = void 0, this.capLevelController = void 0, this.latencyController = void 0, this.levelController = void 0, this.audioStreamController = void 0, this.subtititleStreamController = void 0, this.audioTrackController = void 0, this.subtitleTrackController = void 0, this.interstitialsController = void 0, this.iframeController = void 0, this.gapController = void 0, this.emeController = void 0, this.cmcdController = void 0, this._media = null, this._sessionId = void 0, this.triggeringException = void 0, this.started = !1;
		let n = this.logger = oi(t.debug || !1, "Hls instance", t.loggerId || t.assetPlayerId), r = this.config = o6(e.DefaultConfig, t, n);
		this.userConfig = t, r.progressive && c6(r, n);
		let { streamController: i, abrController: a, bufferController: o, capLevelController: s, errorController: c, fpsController: l, id3TrackController: u, iframeController: d, gapController: f } = r, p = new c(this), m = this.abrController = new a(this), h = new hh(this), g = r.interstitialsController, _ = g ? this.interstitialsController = new g(this, e) : null, v = o ? this.bufferController = new o(this, h) : null, y = s ? this.capLevelController = new s(this) : null, b = l ? new l(this) : null, x = r.cmcdController, S = x ? this.cmcdController = new x(this) : null, C = new eb(this), w = r.contentSteeringController, T = w ? new w(this) : null, E = this.levelController = new l6(this, T), D = u ? new u(this) : void 0, O = new m6(this.config, this.logger), k = this.streamController = new i(this, h, O), A = this.gapController = f ? new f(this, h) : void 0;
		y && y.setStreamController(k);
		let j = [
			C,
			E,
			k
		];
		_ && j.splice(1, 0, _), T && j.splice(1, 0, T), this.networkControllers = j;
		let M = [m];
		v && M.push(v), A && M.push(A), y && M.push(y), b && (b.setStreamController(k), M.push(b)), D && M.push(D), M.push(h), this.audioTrackController = this.createController(r.audioTrackController, j);
		let N = r.audioStreamController;
		N && j.push(this.audioStreamController = new N(this, h, O)), this.subtitleTrackController = this.createController(r.subtitleTrackController, j);
		let ee = r.subtitleStreamController;
		ee && j.push(this.subtititleStreamController = new ee(this, h, O)), this.createController(r.timelineController, M), O.emeController = this.emeController = this.createController(r.emeController, M), S && M.push(S), this.latencyController = this.createController(r.latencyController, M), this.coreComponents = M, this.iframeController = d ? new d(this, e) : void 0, j.push(p);
		let te = p.onErrorOut;
		typeof te == "function" && this.on(V.ERROR, te, p), this.on(V.MANIFEST_LOADED, C.onManifestLoaded, C);
	}
	createController(e, t) {
		if (e) {
			let n = new e(this);
			return t && t.push(n), n;
		}
		return null;
	}
	on(e, t, n = this) {
		this._emitter.on(e, t, n);
	}
	once(e, t, n = this) {
		this._emitter.once(e, t, n);
	}
	removeAllListeners(e) {
		this._emitter.removeAllListeners(e);
	}
	off(e, t, n = this, r) {
		this._emitter.off(e, t, n, r);
	}
	listeners(e) {
		return this._emitter.listeners(e);
	}
	emit(e, t, n) {
		return this._emitter.emit(e, t, n);
	}
	trigger(e, t) {
		if (this.config.debug) return this.emit(e, e, t);
		try {
			return this.emit(e, e, t);
		} catch (t) {
			if (this.logger.error("An internal error happened while handling event " + e + ". Error message: \"" + t.message + "\". Here is a stacktrace:", t), !this.triggeringException) {
				this.triggeringException = !0;
				let n = e === V.ERROR;
				this.trigger(V.ERROR, {
					type: z.OTHER_ERROR,
					details: B.INTERNAL_EXCEPTION,
					fatal: n,
					event: e,
					error: t
				}), this.triggeringException = !1;
			}
		}
		return !1;
	}
	listenerCount(e) {
		return this._emitter.listenerCount(e);
	}
	destroy() {
		this.logger.log("destroy"), this.trigger(V.DESTROYING, void 0), this.detachMedia(), this.removeAllListeners(), this._autoLevelCapping = -1, this._url = null, this.networkControllers.forEach((e) => e.destroy()), this.networkControllers.length = 0, this.coreComponents.forEach((e) => e.destroy()), this.coreComponents.length = 0, this.iframeController = void 0;
		let e = this.config;
		e.xhrSetup = e.fetchSetup = void 0, this.userConfig = null;
	}
	attachMedia(e) {
		if (!e || "media" in e && !e.media) {
			let t = /* @__PURE__ */ Error(`attachMedia failed: invalid argument (${e})`);
			this.trigger(V.ERROR, {
				type: z.OTHER_ERROR,
				details: B.ATTACH_MEDIA_ERROR,
				fatal: !0,
				error: t
			});
			return;
		}
		this.logger.log("attachMedia"), this._media && (this.logger.warn("media must be detached before attaching"), this.detachMedia());
		let t = "media" in e, n = t ? e.media : e, r = t ? e : { media: n };
		this._media = n, this.trigger(V.MEDIA_ATTACHING, r);
	}
	detachMedia() {
		this.logger.log("detachMedia");
		let e = {};
		this.trigger(V.MEDIA_DETACHING, e), this._media = null, this.trigger(V.MEDIA_DETACHED, e);
	}
	transferMedia() {
		this._media = null;
		let e = this.bufferController?.transferMedia() || null, t = { transferMedia: e };
		return this.trigger(V.MEDIA_DETACHING, t), this.trigger(V.MEDIA_DETACHED, t), e;
	}
	loadSource(e) {
		var t;
		this.stopLoad();
		let n = this.media, r = this._url, i = this._url = dn.buildAbsoluteURL(self.location.href, e, { alwaysNormalize: !0 });
		this._autoLevelCapping = -1, this._maxHdcpLevel = null, this.logger.log(`loadSource:${i}`), n && r && (r !== i || (t = this.bufferController) != null && t.hasSourceTypes()) && (this.detachMedia(), this.attachMedia(n)), this.trigger(V.MANIFEST_LOADING, { url: e });
	}
	get url() {
		return this._url;
	}
	get hasEnoughToStart() {
		return this.streamController.hasEnoughToStart;
	}
	get startPosition() {
		return this.streamController.startPositionValue;
	}
	startLoad(e = -1, t) {
		this.logger.log(`startLoad(${e + (t ? ", <skip seek to start>" : "")})`), this.started = !0, this.resumeBuffering();
		for (let n = 0; n < this.networkControllers.length && (this.networkControllers[n].startLoad(e, t), this.started && this.networkControllers); n++);
	}
	stopLoad() {
		this.logger.log("stopLoad"), this.started = !1;
		for (let e = 0; e < this.networkControllers.length && (this.networkControllers[e].stopLoad(), !this.started && this.networkControllers); e++);
	}
	get loadingEnabled() {
		return this.started && this.streamController.state !== $.STOPPED;
	}
	get bufferingEnabled() {
		return this.streamController.bufferingEnabled;
	}
	resumeBuffering() {
		this.bufferingEnabled || (this.logger.log("resume buffering"), this.networkControllers.forEach((e) => {
			e.resumeBuffering && e.resumeBuffering();
		}));
	}
	pauseBuffering() {
		this.bufferingEnabled && (this.logger.log("pause buffering"), this.networkControllers.forEach((e) => {
			e.pauseBuffering && e.pauseBuffering();
		}));
	}
	get inFlightFragments() {
		let e = { [U.MAIN]: this.streamController.inFlightFrag };
		return this.audioStreamController && (e[U.AUDIO] = this.audioStreamController.inFlightFrag), this.subtititleStreamController && (e[U.SUBTITLE] = this.subtititleStreamController.inFlightFrag), e;
	}
	swapAudioCodec() {
		this.logger.log("swapAudioCodec"), this.streamController.swapAudioCodec();
	}
	recoverMediaError() {
		this.logger.log("recoverMediaError");
		let e = this._media, t = this.started, n = e?.currentTime;
		this.detachMedia(), e && (this.attachMedia(e), t && (n ? this.startLoad(n) : this.config.autoStartLoad || this.startLoad()));
	}
	removeLevel(e) {
		this.levelController.removeLevel(e);
	}
	get sessionId() {
		let e = this._sessionId;
		return e ||= this._sessionId = na();
	}
	get levels() {
		return this.levelController.levels || [];
	}
	get latestLevelDetails() {
		return this.streamController.getLevelDetails() || null;
	}
	get loadLevelObj() {
		return this.levelController.loadLevelObj;
	}
	get currentLevel() {
		return this.streamController.currentLevel;
	}
	set currentLevel(e) {
		this.logger.log(`set currentLevel:${e}`), this.levelController.manualLevel = e, this.streamController.immediateLevelSwitch();
	}
	get nextLevel() {
		return this.streamController.nextLevel;
	}
	set nextLevel(e) {
		this.logger.log(`set nextLevel:${e}`), this.levelController.manualLevel = e, this.streamController.nextLevelSwitch();
	}
	get loadLevel() {
		return this.levelController.level;
	}
	set loadLevel(e) {
		this.logger.log(`set loadLevel:${e}`), this.levelController.manualLevel = e;
	}
	get nextLoadLevel() {
		return this.levelController.nextLoadLevel;
	}
	set nextLoadLevel(e) {
		this.levelController.nextLoadLevel = e;
	}
	get firstLevel() {
		return Math.max(this.levelController.firstLevel, this.minAutoLevel);
	}
	set firstLevel(e) {
		this.logger.log(`set firstLevel:${e}`), this.levelController.firstLevel = e;
	}
	get startLevel() {
		let e = this.levelController.startLevel;
		return e === -1 && this.abrController.forcedAutoLevel > -1 ? this.abrController.forcedAutoLevel : e;
	}
	set startLevel(e) {
		this.logger.log(`set startLevel:${e}`), e !== -1 && (e = Math.max(e, this.minAutoLevel)), this.levelController.startLevel = e;
	}
	get capLevelToPlayerSize() {
		return this.config.capLevelToPlayerSize;
	}
	set capLevelToPlayerSize(e) {
		let t = this.capLevelController, n = !!e;
		t && n !== this.config.capLevelToPlayerSize && (n ? t.startCapping() : (t.stopCapping(), this.autoLevelCapping = -1, this.streamController.nextLevelSwitch()), this.config.capLevelToPlayerSize = n);
	}
	get autoLevelCapping() {
		return this._autoLevelCapping;
	}
	get bandwidthEstimate() {
		let { bwEstimator: e } = this.abrController;
		return e ? e.getEstimate() : NaN;
	}
	set bandwidthEstimate(e) {
		this.abrController.resetEstimator(e);
	}
	get abrEwmaDefaultEstimate() {
		let { bwEstimator: e } = this.abrController;
		return e ? e.defaultEstimate : NaN;
	}
	get ttfbEstimate() {
		let { bwEstimator: e } = this.abrController;
		return e ? e.getEstimateTTFB() : NaN;
	}
	set autoLevelCapping(e) {
		this._autoLevelCapping !== e && (this.logger.log(`set autoLevelCapping:${e}`), this._autoLevelCapping = e, this.levelController.checkMaxAutoUpdated());
	}
	get maxHdcpLevel() {
		return this._maxHdcpLevel;
	}
	set maxHdcpLevel(e) {
		eu(e) && this._maxHdcpLevel !== e && (this._maxHdcpLevel = e, this.levelController.checkMaxAutoUpdated());
	}
	get autoLevelEnabled() {
		return this.levelController.manualLevel === -1;
	}
	get manualLevel() {
		return this.levelController.manualLevel;
	}
	get minAutoLevel() {
		let { levels: e, config: { minAutoBitrate: t } } = this;
		if (!e) return 0;
		let n = e.length;
		for (let r = 0; r < n; r++) if (e[r].maxBitrate >= t) return r;
		return 0;
	}
	get maxAutoLevel() {
		let { levels: e, autoLevelCapping: t, maxHdcpLevel: n } = this, r;
		if (r = t === -1 && e != null && e.length ? e.length - 1 : t, n) for (let t = r; t--;) {
			let r = e[t].attrs["HDCP-LEVEL"];
			if (r && r <= n) return t;
		}
		return r;
	}
	get firstAutoLevel() {
		return this.abrController.firstAutoLevel;
	}
	get nextAutoLevel() {
		return this.abrController.nextAutoLevel;
	}
	set nextAutoLevel(e) {
		this.abrController.nextAutoLevel = e;
	}
	get playingDate() {
		return this.streamController.currentProgramDateTime;
	}
	get mainForwardBufferInfo() {
		return this.streamController.getMainFwdBufferInfo();
	}
	get audioForwardBufferInfo() {
		return this.audioStreamController?.getFwdBufferInfo() || null;
	}
	get maxBufferLength() {
		return this.streamController.maxBufferLength;
	}
	setAudioOption(e) {
		return this.audioTrackController?.setAudioOption(e) || null;
	}
	setSubtitleOption(e) {
		return this.subtitleTrackController?.setSubtitleOption(e) || null;
	}
	get allAudioTracks() {
		let e = this.audioTrackController;
		return e ? e.allAudioTracks : [];
	}
	get audioTracks() {
		let e = this.audioTrackController;
		return e ? e.audioTracks : [];
	}
	get audioTrack() {
		let e = this.audioTrackController;
		return e ? e.audioTrack : -1;
	}
	set audioTrack(e) {
		let t = this.audioTrackController;
		t && (t.audioTrack = e);
	}
	get nextAudioTrack() {
		return this.audioStreamController?.nextAudioTrack ?? -1;
	}
	set nextAudioTrack(e) {
		let { audioTrackController: t } = this;
		t && (t.nextAudioTrack = e);
	}
	get allSubtitleTracks() {
		let e = this.subtitleTrackController;
		return e ? e.allSubtitleTracks : [];
	}
	get subtitleTracks() {
		let e = this.subtitleTrackController;
		return e ? e.subtitleTracks : [];
	}
	get subtitleTrack() {
		let e = this.subtitleTrackController;
		return e ? e.subtitleTrack : -1;
	}
	get media() {
		return this._media;
	}
	set subtitleTrack(e) {
		let t = this.subtitleTrackController;
		t && (t.subtitleTrack = e);
	}
	get subtitleDisplay() {
		let e = this.subtitleTrackController;
		return e ? e.subtitleDisplay : !1;
	}
	set subtitleDisplay(e) {
		let t = this.subtitleTrackController;
		t && (t.subtitleDisplay = e);
	}
	get lowLatencyMode() {
		return this.config.lowLatencyMode;
	}
	set lowLatencyMode(e) {
		this.config.lowLatencyMode = e;
	}
	get liveSyncPosition() {
		return this.latencyController?.liveSyncPosition ?? null;
	}
	get latency() {
		return this.latencyController?.latency || 0;
	}
	get maxLatency() {
		return this.latencyController?.maxLatency || 0;
	}
	get targetLatency() {
		return this.latencyController?.targetLatency || null;
	}
	set targetLatency(e) {
		this.latencyController && (this.latencyController.targetLatency = e);
	}
	get drift() {
		return this.latencyController?.drift || null;
	}
	get forceStartLoad() {
		return this.streamController.forceStartLoad;
	}
	get pathways() {
		return this.levelController.pathways;
	}
	get pathwayPriority() {
		return this.levelController.pathwayPriority;
	}
	set pathwayPriority(e) {
		this.levelController.pathwayPriority = e;
	}
	get bufferedToEnd() {
		var e;
		return !!((e = this.bufferController) != null && e.bufferedToEnd);
	}
	get interstitialsManager() {
		return null;
	}
	get iframeVariants() {
		return this.levelController.iframeVariants || [];
	}
	createIFramePlayer(e) {
		return null;
	}
	createImageIFramePlayer(e) {
		return null;
	}
	getMediaDecodingInfo(e, t = this.allAudioTracks) {
		let n = mu(t);
		return li.getMediaDecodingInfoPromise(e, n, navigator.mediaCapabilities);
	}
};
tb.defaultConfig = void 0, li.KeySystemFormats, li.KeySystems, li.SubtitleStreamController, li.TimelineController, li.requestMediaKeySystemAccess;
// src/player/transports/hls-transport.ts
var nb = class {
	constructor() {
		this.kind = "hls", this.ctx = null, this.hls = null, this.stopped = !1, this.firstFrameDelivered = !1, this.refreshCount = 0, this.firstFrameTimer = null, this.refreshTimer = null, this.videoCleanup = null;
	}
	async start(e) {
		this.stop(), this.stopped = !1, this.firstFrameDelivered = !1, this.refreshCount = 0, this.ctx = e, e.recordEnabled ? await this.loadRollingWindow(!1) : e.callbacks.onError("HLS_RECORDINGS_DISABLED", "Aufnahmen deaktiviert — HLS-VOD übersprungen.", !0);
	}
	setMuted(e) {
		this.ctx?.videoEl && (this.ctx.videoEl.muted = e);
	}
	stop() {
		if (this.stopped = !0, this.clearTimers(), this.videoCleanup &&= (this.videoCleanup(), null), this.hls) {
			try {
				this.hls.destroy();
			} catch {}
			this.hls = null;
		}
		if (this.ctx?.videoEl) try {
			this.ctx.videoEl.removeAttribute("src"), this.ctx.videoEl.load?.();
		} catch {}
		this.ctx = null;
	}
	async loadRollingWindow(e) {
		let t = this.ctx;
		if (this.stopped || !t) return;
		let n = Math.floor(Date.now() / 1e3), r = null;
		try {
			r = L((await t.dataSource.getVodUrl(t.cameraName, n - 90, n + 30)).master_url);
		} catch (e) {
			this.fail("HLS_VOD_URL_ERROR", e instanceof Error ? e.message : "VOD-URL konnte nicht geladen werden.");
			return;
		}
		if (this.stopped || !this.ctx) return;
		if (!r) {
			this.fail("HLS_UNSAFE_URL", "Unsichere VOD-HLS-URL.");
			return;
		}
		let i = pt(r);
		this.scheduleWindowRefresh(i);
		let a = this.ctx.videoEl;
		if (!a) {
			this.fail("HLS_NO_VIDEO_ELEMENT", "Kein Video-Element verfügbar.");
			return;
		}
		if (e || (this.attachVideoListeners(), this.firstFrameTimer = setTimeout(() => {
			!this.stopped && !this.firstFrameDelivered && this.fail("HLS_FIRST_FRAME_TIMEOUT", "HLS First-Frame Timeout.");
		}, t.timings.firstFrameTimeoutMs)), typeof a.canPlayType == "function" && a.canPlayType("application/vnd.apple.mpegurl")) {
			a.src = r, a.muted = t.muted, Promise.resolve(a.play?.()).catch(() => void 0);
			return;
		}
		if (!tb.isSupported()) {
			this.fail("HLS_UNSUPPORTED", "HLS wird vom Browser nicht unterstützt.");
			return;
		}
		if (this.hls) {
			try {
				this.hls.destroy();
			} catch {}
			this.hls = null;
		}
		let o = new tb({
			enableWorker: !1,
			lowLatencyMode: !1,
			maxBufferLength: 15,
			maxMaxBufferLength: 30,
			xhrSetup: (e) => {
				e.withCredentials = !1;
			}
		});
		this.hls = o, o.on(tb.Events.ERROR, (e, t) => {
			!this.stopped && t?.fatal && (t.type === tb.ErrorTypes.NETWORK_ERROR && this.refreshCount < 1 ? (this.refreshCount += 1, this.loadRollingWindow(!0)) : this.fail("HLS_FATAL_ERROR", `HLS Fehler (${t.details ?? "fatal"})`));
		}), o.loadSource(r), o.attachMedia(a), a.muted = t.muted, Promise.resolve(a.play?.()).catch(() => void 0);
	}
	scheduleWindowRefresh(e) {
		this.refreshTimer !== null && (clearTimeout(this.refreshTimer), this.refreshTimer = null);
		let t = this.ctx?.timings.tokenRefreshLeadMs ?? 3e4, n = 9e4, r = e ? Math.min(0x7fffffff, Math.max(5e3, Math.min(n, e - Date.now() - t))) : n;
		this.refreshTimer = setTimeout(() => {
			this.stopped || this.loadRollingWindow(!0);
		}, r);
	}
	attachVideoListeners() {
		let e = this.ctx?.videoEl;
		if (!e) return;
		let t = () => {
			this.stopped || this.firstFrameDelivered || !this.ctx || (this.firstFrameDelivered = !0, this.firstFrameTimer !== null && (clearTimeout(this.firstFrameTimer), this.firstFrameTimer = null), this.ctx.callbacks.onFirstFrame({
				hasAudioTrack: !0,
				twoWayAudioSupported: !1,
				audioCodec: "aac"
			}));
		}, n = () => {
			!this.stopped && !this.hls && this.fail("HLS_NATIVE_ERROR", "Native HLS Wiedergabe fehlgeschlagen.");
		};
		e.addEventListener("loadeddata", t), e.addEventListener("playing", t), e.addEventListener("error", n), this.videoCleanup = () => {
			e.removeEventListener("loadeddata", t), e.removeEventListener("playing", t), e.removeEventListener("error", n);
		};
	}
	fail(e, t) {
		if (this.stopped || !this.ctx) return;
		let n = this.ctx.callbacks;
		this.stop(), n.onError(e, t);
	}
	clearTimers() {
		this.firstFrameTimer !== null && (clearTimeout(this.firstFrameTimer), this.firstFrameTimer = null), this.refreshTimer !== null && (clearTimeout(this.refreshTimer), this.refreshTimer = null);
	}
}, rb = [
	"video/mp4; codecs=\"avc1.640029, mp4a.40.2\"",
	"video/mp4; codecs=\"avc1.4d0029, mp4a.40.2\"",
	"video/mp4; codecs=\"avc1.640029, opus\"",
	"video/mp4; codecs=\"avc1.640029\"",
	"video/mp4; codecs=\"avc1.4d0029\"",
	"video/mp4; codecs=\"avc1.42E01E\"",
	"video/mp4; codecs=\"hvc1.1.6.L153.B0\""
], ib = [
	"avc1.640029",
	"avc1.4d0029",
	"avc1.42E01E",
	"hvc1.1.6.L153.B0",
	"mp4a.40.2",
	"opus"
];
function ab() {
	if (typeof window > "u") return null;
	let e = window;
	return e.ManagedMediaSource ?? e.MediaSource ?? null;
}
function ob(e) {
	return rb.some((t) => e.isTypeSupported(t)) ? ib.filter((t) => {
		let n = t === "mp4a.40.2" || t === "opus" ? `audio/mp4; codecs="${t}"` : `video/mp4; codecs="${t}"`;
		return e.isTypeSupported(n);
	}) : [];
}
var sb = class {
	constructor() {
		this.kind = "mse", this.ctx = null, this.ws = null, this.mediaSource = null, this.sourceBuffer = null, this.objectUrl = null, this.queue = [], this.negotiatedMime = null, this.stopped = !1, this.firstFrameDelivered = !1, this.lastProgressAtMs = Date.now(), this.wsTimer = null, this.firstFrameTimer = null, this.stallTimer = null, this.videoCleanup = null;
	}
	async start(e) {
		this.stop(), this.stopped = !1, this.firstFrameDelivered = !1, this.queue = [], this.negotiatedMime = null, this.lastProgressAtMs = Date.now(), this.ctx = e;
		let t = ab();
		if (!t) {
			e.callbacks.onError("MSE_UNSUPPORTED", "MediaSource API nicht verfügbar.", !0);
			return;
		}
		let n = ft(e.streamUrls?.mse_ws_url);
		if (!n) {
			e.callbacks.onError("MSE_URL_MISSING", "Keine gültige MSE-Proxy-URL.", !0);
			return;
		}
		let r = ob(t);
		if (r.length === 0) {
			e.callbacks.onError("MSE_NO_CODECS", "Keine unterstützten fMP4-Codecs.", !0);
			return;
		}
		let i = new t();
		this.mediaSource = i;
		let a = URL.createObjectURL(i);
		this.objectUrl = a, e.videoEl && (e.videoEl.src = a, e.videoEl.muted = e.muted, this.attachVideoListeners(), Promise.resolve(e.videoEl.play?.()).catch(() => void 0)), this.firstFrameTimer = setTimeout(() => {
			!this.stopped && !this.firstFrameDelivered && this.fail("MSE_FIRST_FRAME_TIMEOUT", "MSE First-Frame Timeout.");
		}, e.timings.firstFrameTimeoutMs);
		let o = () => {
			if (this.stopped) return;
			let i = new WebSocket(n);
			i.binaryType = "arraybuffer", this.ws = i, this.wsTimer = setTimeout(() => {
				!this.stopped && i.readyState !== WebSocket.OPEN && this.fail("MSE_WS_TIMEOUT", "MSE WebSocket Connect-Timeout.");
			}, e.timings.wsConnectTimeoutMs), i.onopen = () => {
				this.stopped || (this.wsTimer !== null && (clearTimeout(this.wsTimer), this.wsTimer = null), i.send(JSON.stringify({
					type: "mse",
					value: r.join(",")
				})));
			}, i.onmessage = (e) => {
				this.stopped || (this.lastProgressAtMs = Date.now(), typeof e.data == "string" ? this.handleTextFrame(e.data, t) : e.data instanceof ArrayBuffer && this.enqueueChunk(e.data));
			}, i.onerror = () => {
				this.stopped || (this.firstFrameDelivered ? this.ctx?.callbacks.onDisconnected("MSE WebSocket Fehler.") : this.fail("MSE_WS_ERROR", "MSE WebSocket Fehler."));
			}, i.onclose = () => {
				this.stopped || (this.firstFrameDelivered ? this.ctx?.callbacks.onDisconnected("MSE WebSocket geschlossen.") : this.fail("MSE_WS_CLOSED", "MSE WebSocket vor First-Frame geschlossen."));
			};
		};
		i.readyState === "open" ? o() : i.addEventListener("sourceopen", o, { once: !0 }), this.stallTimer = setInterval(() => {
			!this.stopped && this.ctx && this.firstFrameDelivered && Date.now() - this.lastProgressAtMs > this.ctx.timings.stallTimeoutMs && this.ctx.callbacks.onDisconnected("MSE Decoder-Stall (>5s).");
		}, 1e3);
	}
	setMuted(e) {
		this.ctx?.videoEl && (this.ctx.videoEl.muted = e);
	}
	stop() {
		if (this.stopped = !0, this.clearTimers(), this.videoCleanup &&= (this.videoCleanup(), null), this.ws) {
			try {
				this.ws.onopen = null, this.ws.onmessage = null, this.ws.onerror = null, this.ws.onclose = null, (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) && this.ws.close();
			} catch {}
			this.ws = null;
		}
		if (this.mediaSource && this.mediaSource.readyState === "open") try {
			this.mediaSource.endOfStream();
		} catch {}
		if (this.mediaSource = null, this.sourceBuffer = null, this.queue = [], this.ctx?.videoEl) try {
			this.ctx.videoEl.removeAttribute("src"), this.ctx.videoEl.load?.();
		} catch {}
		if (this.objectUrl) {
			try {
				URL.revokeObjectURL(this.objectUrl);
			} catch {}
			this.objectUrl = null;
		}
		this.ctx = null;
	}
	handleTextFrame(e, t) {
		let n;
		try {
			n = JSON.parse(e);
		} catch {
			return;
		}
		if (n.type === "error") {
			this.fail("MSE_UPSTREAM_ERROR", n.value || "MSE Upstream-Fehler.");
			return;
		}
		if (n.type !== "mse" || typeof n.value != "string" || !this.mediaSource) return;
		let r = n.value;
		if (!t.isTypeSupported(r)) this.fail("MSE_CODEC_REJECTED", `Codec nicht unterstützt: ${r}`);
		else try {
			this.negotiatedMime = r;
			let e = this.mediaSource.addSourceBuffer(r);
			this.sourceBuffer = e, e.addEventListener("updateend", () => {
				this.stopped || (this.maintainBufferHygiene(), this.flushQueue());
			}), e.addEventListener("error", () => {
				this.stopped || this.fail("MSE_SOURCE_BUFFER_ERROR", "SourceBuffer Fehler.");
			}), this.flushQueue();
		} catch (e) {
			this.fail("MSE_ADD_BUFFER_FAILED", e instanceof Error ? e.message : "addSourceBuffer fehlgeschlagen.");
		}
	}
	enqueueChunk(e) {
		this.queue.push(e), this.queue.length > 60 && this.queue.splice(0, this.queue.length - 60), this.flushQueue();
	}
	flushQueue() {
		let e = this.sourceBuffer;
		if (this.stopped || !e || e.updating || this.queue.length === 0) return;
		let t = this.queue.shift();
		try {
			e.appendBuffer(t);
		} catch (e) {
			e instanceof DOMException && e.name === "QuotaExceededError" ? (this.trimToRecentSeconds(4), this.queue.unshift(t)) : this.fail("MSE_APPEND_ERROR", e instanceof Error ? e.message : "appendBuffer fehlgeschlagen.");
		}
	}
	maintainBufferHygiene() {
		let e = this.sourceBuffer, t = this.ctx?.videoEl;
		if (!e || e.updating || e.buffered.length === 0) return;
		let n = e.buffered.start(0), r = e.buffered.end(e.buffered.length - 1);
		if (r - n > 30) try {
			e.remove(n, r - 10);
		} catch {}
		if (t && Number.isFinite(t.currentTime)) {
			let e = r - t.currentTime;
			e > 3.5 ? (t.currentTime = Math.max(0, r - .25), t.playbackRate = 1) : e > 1.5 ? t.playbackRate = 1.08 : t.playbackRate !== 1 && (t.playbackRate = 1);
		}
	}
	trimToRecentSeconds(e) {
		let t = this.sourceBuffer;
		if (!t || t.updating || t.buffered.length === 0) return;
		let n = t.buffered.start(0), r = t.buffered.end(t.buffered.length - 1);
		if (r - n > e) try {
			t.remove(n, r - e);
		} catch {}
	}
	attachVideoListeners() {
		let e = this.ctx?.videoEl;
		if (!e) return;
		let t = () => this.deliverFirstFrame();
		e.addEventListener("loadeddata", t), e.addEventListener("playing", t), this.videoCleanup = () => {
			e.removeEventListener("loadeddata", t), e.removeEventListener("playing", t);
		};
	}
	deliverFirstFrame() {
		if (this.stopped || this.firstFrameDelivered || !this.ctx) return;
		this.firstFrameDelivered = !0, this.firstFrameTimer !== null && (clearTimeout(this.firstFrameTimer), this.firstFrameTimer = null);
		let e = this.ctx.streamUrls?.capabilities, t = !!this.negotiatedMime?.includes("mp4a") || !!this.negotiatedMime?.includes("opus"), n = !!(e?.mse_audio_supported || t), r = pt(this.ctx.streamUrls?.mse_ws_url) ?? (this.ctx.streamUrls?.expires_at ? this.ctx.streamUrls.expires_at * 1e3 : null);
		this.ctx.callbacks.onFirstFrame({
			hasAudioTrack: n,
			twoWayAudioSupported: !1,
			audioCodec: n ? e?.audio_codec ?? "aac/opus" : null,
			tokenExpiresAtMs: r
		});
	}
	fail(e, t) {
		if (this.stopped || !this.ctx) return;
		let n = this.ctx.callbacks;
		this.stop(), n.onError(e, t);
	}
	clearTimers() {
		this.wsTimer !== null && (clearTimeout(this.wsTimer), this.wsTimer = null), this.firstFrameTimer !== null && (clearTimeout(this.firstFrameTimer), this.firstFrameTimer = null), this.stallTimer !== null && (clearInterval(this.stallTimer), this.stallTimer = null);
	}
}, cb = class {
	constructor() {
		this.kind = "snapshot", this.ctx = null, this.stopped = !1, this.tick = 0, this.consecutiveFailures = 0, this.pollTimer = null, this.refreshTimer = null, this.currentBaseUrl = null, this.preloadImage = null;
	}
	async start(e) {
		this.stop(), this.stopped = !1, this.tick = 0, this.consecutiveFailures = 0, this.ctx = e;
		let t = L(e.streamUrls?.snapshot_url) ?? L(e.fallbackSnapshotUrl);
		if (!t) {
			e.callbacks.onError("SNAPSHOT_URL_MISSING", "Signierte Snapshot-URL nicht verfügbar.", !0);
			return;
		}
		this.currentBaseUrl = t, this.scheduleTokenRefresh(t, e.streamUrls?.expires_at);
		let n = this.buildTickUrl(t, this.tick), r = pt(t) ?? (e.streamUrls?.expires_at ? e.streamUrls.expires_at * 1e3 : null);
		this.ctx.callbacks.onSnapshotFrame(n, r), e.callbacks.onFirstFrame({
			hasAudioTrack: !1,
			twoWayAudioSupported: !1,
			audioCodec: null,
			tokenExpiresAtMs: r
		});
		let i = e.focused ? e.timings.snapshotIntervalFocusedMs : e.timings.snapshotIntervalGridMs;
		this.pollTimer = setInterval(() => {
			this.stopped || this.pollNextFrame();
		}, i);
	}
	stop() {
		this.stopped = !0, this.pollTimer !== null && (clearInterval(this.pollTimer), this.pollTimer = null), this.refreshTimer !== null && (clearTimeout(this.refreshTimer), this.refreshTimer = null), this.preloadImage &&= (this.preloadImage.onload = null, this.preloadImage.onerror = null, null), this.ctx = null;
	}
	pollNextFrame() {
		if (this.stopped || !this.ctx || !this.currentBaseUrl) return;
		this.tick += 1;
		let e = this.buildTickUrl(this.currentBaseUrl, this.tick), t = pt(this.currentBaseUrl);
		if (typeof Image > "u") {
			this.ctx.callbacks.onSnapshotFrame(e, t);
			return;
		}
		let n = new Image();
		this.preloadImage = n, n.onload = () => {
			!this.stopped && this.ctx && this.preloadImage === n && (this.consecutiveFailures = 0, this.ctx.callbacks.onSnapshotFrame(e, t));
		}, n.onerror = () => {
			if (!this.stopped && this.ctx && this.preloadImage === n && (this.consecutiveFailures += 1, this.consecutiveFailures >= 3)) {
				let e = this.ctx.callbacks;
				this.stop(), e.onError("SNAPSHOT_FAILED", "Snapshot-Abruf 3x in Folge fehlgeschlagen.", !0);
			}
		}, n.src = e;
	}
	buildTickUrl(e, t) {
		let n = this.ctx;
		return `${e}${e.includes("?") ? "&" : "?"}bbox=${n?.bbox ? "1" : "0"}&zones=${n?.zones ? "1" : "0"}&t=${t}`;
	}
	scheduleTokenRefresh(e, t) {
		if (this.refreshTimer !== null && (clearTimeout(this.refreshTimer), this.refreshTimer = null), !this.ctx) return;
		let n = pt(e) ?? (t ? t * 1e3 : null);
		if (!n) return;
		let r = this.ctx.timings.tokenRefreshLeadMs, i = n - Date.now() - r, a = Math.min(0x7fffffff, Math.max(1e3, i));
		this.refreshTimer = setTimeout(async () => {
			if (!this.stopped && this.ctx) try {
				let e = await this.ctx.dataSource.getStreamUrls(this.ctx.streamName, this.ctx.cameraName);
				if (this.stopped || !this.ctx) return;
				let t = L(e.snapshot_url);
				t && (this.currentBaseUrl = t, this.ctx.callbacks.onTokenRefreshed(e), this.scheduleTokenRefresh(t, e.expires_at));
			} catch {}
		}, a);
	}
}, lb = {
	15: 900,
	60: 3600,
	360: 21600,
	1440: 86400
};
function ub(e, t, n) {
	return n <= t ? t : Math.min(n, Math.max(t, e));
}
function db(e, t, n, r) {
	if (r <= 0 || n <= t) return 0;
	let i = (e - t) / (n - t);
	return Math.min(r, Math.max(0, i * r));
}
function fb(e, t, n, r) {
	return r <= 0 || n <= t ? t : t + Math.min(r, Math.max(0, e)) / r * (n - t);
}
function pb(e, t, n) {
	if (t <= e) return [];
	let r = n <= 15 ? 120 : n <= 60 ? 600 : n <= 360 ? 3600 : 14400, i = Math.ceil(e / r) * r, a = [];
	for (let e = i; e <= t; e += r) a.push(e);
	return a;
}
// src/state/sync-playback.ts
function mb(e, t) {
	let n = Math.max(1, Math.floor(e)), r = lb[t] ?? 3600;
	return {
		mode: "live",
		coupled: !0,
		anchorTimestamp: n,
		paused: !1,
		playbackRate: 1,
		scrubbing: !1,
		windowStart: Math.max(0, n - r),
		windowEnd: n,
		vodWindow: null,
		seekSeq: 0,
		leaderCamera: null
	};
}
function hb(e, t) {
	let n = Math.max(2, Math.floor(t)), r = Math.floor(e), i = Math.max(1, r - 600), a = Math.max(i + 1, Math.min(n, r + 1200));
	return a - i < 60 && (i = Math.max(1, a - 60)), {
		start: i,
		end: Math.max(i + 1, a)
	};
}
function gb(e, t, n = 15) {
	return e ? e.end - e.start <= n * 2 ? t >= e.start && t <= e.end : t >= e.start + n && t <= e.end - n : !1;
}
function _b(e, t, n = 5) {
	if (!e || e.length === 0) return !1;
	for (let r of e) if (t >= r.start_time - n && t <= r.end_time + n) return !0;
	return !1;
}
function e8(e, t, n, r) {
	if (e.length === 0) return r;
	if (r) {
		let i = e.find((e) => e.name === r);
		if (i && i.record_enabled && _b(t[i.name], n)) return i.name;
	}
	for (let r of e) if (r.record_enabled && _b(t[r.name], n)) return r.name;
	return r ?? e[0].name;
}
function t8(e, t, n) {
	let r = e - t, i = Math.abs(r);
	return i <= .4 ? {
		action: "none",
		playbackRate: n
	} : i <= 2 ? {
		action: "nudge",
		playbackRate: Number((n * (r > 0 ? 1.05 : .95)).toFixed(3))
	} : {
		action: "resync",
		playbackRate: n,
		targetTimestamp: e
	};
}
function n8(e, t, n = 2) {
	return e >= Math.floor(t) - n;
}
function r8(e, t, n, r) {
	let i = Math.max(2, Math.floor(n)), a = Math.max(60, e.windowEnd - e.windowStart || 3600), o = e.mode === "live" && !e.scrubbing ? Math.max(0, i - a) : e.windowStart, s = e.mode === "live" && !e.scrubbing ? i : e.windowEnd, c = ub(t, o, s), l = gb(e.vodWindow, c) ? e.vodWindow : hb(c, i);
	return {
		...e,
		mode: "vod",
		anchorTimestamp: c,
		scrubbing: !1,
		windowStart: o,
		windowEnd: s,
		vodWindow: l,
		seekSeq: e.seekSeq + 1,
		leaderCamera: r ?? e.leaderCamera
	};
}
function i8(e, t, n) {
	let r = Math.max(1, Math.floor(t)), i = lb[n] ?? 3600;
	return {
		...e,
		mode: "live",
		anchorTimestamp: r,
		paused: !1,
		playbackRate: 1,
		scrubbing: !1,
		windowStart: Math.max(0, r - i),
		windowEnd: r,
		vodWindow: null,
		seekSeq: e.seekSeq + 1
	};
}
// src/player/transports/vod-hls-transport.ts
var a8 = class {
	constructor() {
		this.ctx = null, this.hls = null, this.window = null, this.tokenExpiresAtMs = null, this.paused = !1, this.playbackRate = 1, this.stopped = !1, this.networkRetryCount = 0, this.readyDelivered = !1, this.targetOffsetSec = 0, this.loadSeq = 0, this.refreshTimer = null, this.timeUpdateTimer = null, this.videoCleanup = null;
	}
	async startVod(e) {
		this.stop(), this.stopped = !1, this.ctx = e, this.paused = e.paused, this.playbackRate = e.playbackRate, this.networkRetryCount = 0, await this.loadWindow(e.timestamp, !1, e.nowSec);
	}
	async seekTo(e, t) {
		if (this.stopped || !this.ctx) return;
		let n = this.tokenExpiresAtMs === null ? 1e400 : this.tokenExpiresAtMs - Date.now();
		if (this.window && gb(this.window, e, 15) && n > 3e4) {
			let t = Math.max(0, this.window.end - this.window.start), n = Math.min(t, Math.max(0, e - this.window.start));
			this.targetOffsetSec = n;
			let r = this.ctx.videoEl;
			if (r) try {
				r.currentTime = n, r.playbackRate = this.playbackRate, this.paused ? r.pause?.() : Promise.resolve(r.play?.()).catch(() => void 0);
			} catch {}
			this.ctx.callbacks.onTimeUpdate(this.window.start + n), this.ctx.callbacks.onStatusChange(this.paused ? "paused" : "playing", null);
		} else await this.loadWindow(e, !1, t);
	}
	setPaused(e) {
		this.paused = e;
		let t = this.ctx?.videoEl;
		t && (e ? t.pause?.() : (t.playbackRate = this.playbackRate, Promise.resolve(t.play?.()).catch(() => void 0))), this.ctx?.callbacks.onStatusChange(e ? "paused" : "playing", null);
	}
	setPlaybackRate(e) {
		this.playbackRate = e, this.ctx?.videoEl && (this.ctx.videoEl.playbackRate = e);
	}
	setMuted(e) {
		this.ctx?.videoEl && (this.ctx.videoEl.muted = e);
	}
	syncClock(e, t) {
		if (this.stopped || !this.ctx || !this.window || this.paused) return;
		let n = this.getCurrentUnixTimestamp();
		if (n === null) return;
		let r = t8(e, n, t);
		r.action === "nudge" && this.ctx.videoEl ? this.ctx.videoEl.playbackRate = r.playbackRate : r.action === "resync" && r.targetTimestamp !== void 0 ? (this.ctx.videoEl && (this.ctx.videoEl.playbackRate = t), this.seekTo(r.targetTimestamp)) : r.action === "none" && this.ctx.videoEl && this.ctx.videoEl.playbackRate !== t && (this.ctx.videoEl.playbackRate = t);
	}
	getCurrentUnixTimestamp() {
		if (!this.window) return null;
		let e = this.ctx?.videoEl;
		return !e || !Number.isFinite(e.currentTime) ? this.window.start + this.targetOffsetSec : this.window.start + Math.max(0, e.currentTime);
	}
	getWindow() {
		return this.window;
	}
	stop() {
		if (this.stopped = !0, this.loadSeq += 1, this.clearTimers(), this.videoCleanup &&= (this.videoCleanup(), null), this.hls) {
			try {
				this.hls.destroy();
			} catch {}
			this.hls = null;
		}
		if (this.ctx?.videoEl) try {
			this.ctx.videoEl.playbackRate = 1, this.ctx.videoEl.removeAttribute("src"), this.ctx.videoEl.load?.();
		} catch {}
		this.window = null, this.tokenExpiresAtMs = null, this.readyDelivered = !1, this.ctx = null;
	}
	async loadWindow(e, t, n) {
		let r = this.ctx;
		if (this.stopped || !r) return;
		let i = ++this.loadSeq, a = n ?? Math.floor(Date.now() / 1e3), o = t && this.window ? this.window : hb(e, a);
		t || (this.window = o, this.readyDelivered = !1, r.callbacks.onLoading(o), r.callbacks.onStatusChange("loading", null));
		let s = null;
		try {
			s = L((await r.dataSource.getVodUrl(r.cameraName, o.start, o.end)).master_url);
		} catch (e) {
			if (this.stopped || i !== this.loadSeq) return;
			r.callbacks.onStatusChange("error", null), r.callbacks.onError("VOD_URL_ERROR", e instanceof Error ? e.message : "VOD-URL konnte nicht geladen werden.");
			return;
		}
		if (this.stopped || !this.ctx || i !== this.loadSeq) return;
		if (!s) {
			this.ctx.callbacks.onStatusChange("error", null), this.ctx.callbacks.onError("VOD_UNSAFE_URL", "Unsichere VOD-HLS-URL.");
			return;
		}
		this.window = o, this.tokenExpiresAtMs = pt(s), t && this.ctx.callbacks.onTokenRefreshed(this.tokenExpiresAtMs), this.scheduleTokenRefresh();
		let c = Math.max(0, o.end - o.start), l = t ? Math.min(c, Math.max(0, this.ctx.videoEl?.currentTime ?? this.targetOffsetSec)) : Math.min(c, Math.max(0, e - o.start));
		this.targetOffsetSec = l;
		let u = this.ctx.videoEl;
		if (!u) {
			this.readyDelivered = !0, this.ctx.callbacks.onReady({
				window: o,
				tokenExpiresAtMs: this.tokenExpiresAtMs,
				paused: this.paused,
				playbackRate: this.playbackRate
			}), this.ctx.callbacks.onTimeUpdate(o.start + l);
			return;
		}
		if (this.attachVideoListeners(o), this.startTimeUpdateLoop(), typeof u.canPlayType == "function" && u.canPlayType("application/vnd.apple.mpegurl")) {
			u.addEventListener("loadedmetadata", () => {
				if (!(this.stopped || i !== this.loadSeq)) {
					try {
						u.currentTime = l, u.playbackRate = this.playbackRate;
					} catch {}
					this.paused ? u.pause?.() : Promise.resolve(u.play?.()).catch(() => void 0);
				}
			}, { once: !0 }), u.muted = this.ctx.muted, u.src = s;
			return;
		}
		if (!tb.isSupported()) {
			this.ctx.callbacks.onStatusChange("error", null), this.ctx.callbacks.onError("VOD_HLS_UNSUPPORTED", "HLS wird vom Browser nicht unterstützt.");
			return;
		}
		if (this.hls) {
			try {
				this.hls.destroy();
			} catch {}
			this.hls = null;
		}
		let d = new tb({
			enableWorker: !1,
			lowLatencyMode: !1,
			startPosition: l,
			maxBufferLength: 30,
			maxMaxBufferLength: 60,
			xhrSetup: (e) => {
				e.withCredentials = !1;
			}
		});
		this.hls = d, d.on(tb.Events.MANIFEST_PARSED, () => {
			if (!this.stopped && i === this.loadSeq && this.ctx) {
				try {
					u.currentTime = l, u.playbackRate = this.playbackRate;
				} catch {}
				u.muted = this.ctx.muted, this.paused ? u.pause?.() : Promise.resolve(u.play?.()).catch(() => void 0), this.deliverReady(o);
			}
		}), d.on(tb.Events.ERROR, (t, n) => {
			if (!this.stopped && i === this.loadSeq && n?.fatal && this.ctx) {
				if (n.type === tb.ErrorTypes.NETWORK_ERROR && this.networkRetryCount < 1) {
					this.networkRetryCount += 1;
					let t = this.getCurrentUnixTimestamp() ?? e;
					this.loadWindow(t, !0);
				} else this.ctx.callbacks.onStatusChange("error", null), this.ctx.callbacks.onError("VOD_HLS_FATAL_ERROR", `VOD-HLS Fehler (${n.details ?? "fatal"})`);
			}
		}), d.loadSource(s), d.attachMedia(u);
	}
	deliverReady(e) {
		this.stopped || this.readyDelivered || !this.ctx || (this.readyDelivered = !0, this.ctx.callbacks.onReady({
			window: e,
			tokenExpiresAtMs: this.tokenExpiresAtMs,
			paused: this.paused,
			playbackRate: this.playbackRate
		}));
	}
	attachVideoListeners(e) {
		this.videoCleanup &&= (this.videoCleanup(), null);
		let t = this.ctx?.videoEl;
		if (!t) return;
		let n = () => {
			!this.stopped && this.ctx && this.deliverReady(e);
		}, r = () => {
			!this.stopped && !this.hls && this.ctx && (this.ctx.callbacks.onStatusChange("error", null), this.ctx.callbacks.onError("VOD_NATIVE_HLS_ERROR", "Native VOD-HLS Wiedergabe fehlgeschlagen."));
		};
		t.addEventListener("loadeddata", n), t.addEventListener("playing", n), t.addEventListener("error", r), this.videoCleanup = () => {
			t.removeEventListener("loadeddata", n), t.removeEventListener("playing", n), t.removeEventListener("error", r);
		};
	}
	startTimeUpdateLoop() {
		this.timeUpdateTimer !== null && clearInterval(this.timeUpdateTimer), this.timeUpdateTimer = setInterval(() => {
			if (this.stopped || !this.ctx || this.paused) return;
			let e = this.getCurrentUnixTimestamp();
			e !== null && this.ctx.callbacks.onTimeUpdate(e);
		}, 250);
	}
	scheduleTokenRefresh() {
		if (this.refreshTimer !== null && (clearTimeout(this.refreshTimer), this.refreshTimer = null), !this.tokenExpiresAtMs) return;
		let e = this.ctx?.tokenRefreshLeadMs ?? 3e4, t = Math.min(0x7fffffff, Math.max(5e3, this.tokenExpiresAtMs - Date.now() - e));
		this.refreshTimer = setTimeout(() => {
			if (this.stopped) return;
			let e = this.getCurrentUnixTimestamp() ?? this.window?.start ?? 1;
			this.loadWindow(e, !0);
		}, t);
	}
	clearTimers() {
		this.refreshTimer !== null && (clearTimeout(this.refreshTimer), this.refreshTimer = null), this.timeUpdateTimer !== null && (clearInterval(this.timeUpdateTimer), this.timeUpdateTimer = null);
	}
}, o8 = class {
	constructor() {
		this.kind = "webrtc", this.ctx = null, this.pc = null, this.ws = null, this.audioSender = null, this.mediaStream = null, this.wsTimer = null, this.firstFrameTimer = null, this.iceGraceTimer = null, this.firstFrameDelivered = !1, this.stopped = !1, this.fallbackTried = !1, this.videoCleanup = null;
	}
	async start(e) {
		if (this.stop(), this.stopped = !1, this.firstFrameDelivered = !1, this.fallbackTried = !1, this.ctx = e, typeof RTCPeerConnection > "u") {
			e.callbacks.onError("WEBRTC_UNSUPPORTED", "RTCPeerConnection ist im Browser nicht verfügbar.", !0);
			return;
		}
		let t = ft(e.streamUrls?.webrtc_ws_url);
		t ? (this.setupFirstFrameWatchdog(), this.startWsSignaling(t)) : await this.startHttpFallback();
	}
	setMuted(e) {
		this.ctx?.videoEl && (this.ctx.videoEl.muted = e);
	}
	async attachPttTrack(e) {
		this.audioSender && typeof this.audioSender.replaceTrack == "function" && await this.audioSender.replaceTrack(e);
	}
	stop() {
		if (this.stopped = !0, this.clearTimers(), this.videoCleanup &&= (this.videoCleanup(), null), this.ws) {
			try {
				this.ws.onopen = null, this.ws.onmessage = null, this.ws.onerror = null, this.ws.onclose = null, (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) && this.ws.close();
			} catch {}
			this.ws = null;
		}
		if (this.closePeerConnection(), this.ctx?.videoEl) try {
			this.ctx.videoEl.srcObject = null;
		} catch {}
		this.ctx = null;
	}
	createPeerConnection() {
		this.closePeerConnection();
		let e = this.ctx, t = new RTCPeerConnection({
			iceServers: [],
			bundlePolicy: "max-bundle",
			rtcpMuxPolicy: "require"
		});
		this.pc = t, this.mediaStream = typeof MediaStream < "u" ? new MediaStream() : null;
		let n = !!e.streamUrls?.capabilities?.two_way_audio;
		t.addTransceiver("video", { direction: "recvonly" });
		let r = t.addTransceiver("audio", { direction: n ? "sendrecv" : "recvonly" });
		return this.audioSender = r.sender ?? null, t.ontrack = (e) => {
			if (this.stopped || !this.ctx) return;
			let t = e.streams?.[0] ?? this.mediaStream;
			t && !e.streams?.[0] && t.addTrack(e.track);
			let n = this.ctx.videoEl;
			n && t && (n.srcObject !== t && (n.srcObject = t), n.muted = this.ctx.muted, Promise.resolve(n.play?.()).catch(() => void 0)), n && n.readyState >= 2 && this.deliverFirstFrame();
		}, t.oniceconnectionstatechange = () => {
			if (this.stopped || !this.ctx) return;
			let e = t.iceConnectionState;
			e === "connected" || e === "completed" ? this.clearIceGraceTimer() : e === "failed" ? (this.clearIceGraceTimer(), this.firstFrameDelivered ? this.ctx.callbacks.onDisconnected("ICE-Verbindung fehlgeschlagen.") : this.fail("WEBRTC_ICE_FAILED", "WebRTC ICE-Verbindung fehlgeschlagen.")) : e === "disconnected" && (this.clearIceGraceTimer(), this.iceGraceTimer = setTimeout(() => {
				!this.stopped && this.ctx && (t.iceConnectionState === "disconnected" || t.iceConnectionState === "failed") && (this.firstFrameDelivered ? this.ctx.callbacks.onDisconnected("WebRTC ICE-Verbindung getrennt.") : this.fail("WEBRTC_ICE_DISCONNECTED", "WebRTC ICE-Timeout."));
			}, this.ctx.timings.iceDisconnectedGraceMs));
		}, this.attachVideoListeners(), t;
	}
	attachVideoListeners() {
		let e = this.ctx?.videoEl;
		if (!e) return;
		this.videoCleanup &&= (this.videoCleanup(), null);
		let t = () => {
			this.deliverFirstFrame();
		};
		e.addEventListener("loadeddata", t), e.addEventListener("playing", t), this.videoCleanup = () => {
			e.removeEventListener("loadeddata", t), e.removeEventListener("playing", t);
		};
	}
	startWsSignaling(e) {
		let t = this.ctx;
		if (!t) return;
		let n;
		try {
			n = this.createPeerConnection();
		} catch (e) {
			this.fail("WEBRTC_INIT_ERROR", e instanceof Error ? e.message : "RTCPeerConnection Initialisierung fehlgeschlagen.");
			return;
		}
		let r = new WebSocket(e);
		this.ws = r, this.wsTimer = setTimeout(() => {
			if (!this.stopped && r.readyState !== WebSocket.OPEN) {
				try {
					r.close();
				} catch {}
				this.startHttpFallback();
			}
		}, t.timings.wsConnectTimeoutMs), n.onicecandidate = (e) => {
			if (this.stopped || r.readyState !== WebSocket.OPEN) return;
			let t = e.candidate ? e.candidate.candidate : "";
			r.send(JSON.stringify({
				type: "webrtc/candidate",
				value: t
			}));
		}, r.onopen = async () => {
			if (!this.stopped) {
				this.wsTimer !== null && (clearTimeout(this.wsTimer), this.wsTimer = null);
				try {
					let e = await n.createOffer();
					if (this.stopped || (await n.setLocalDescription(e), this.stopped || r.readyState !== WebSocket.OPEN)) return;
					r.send(JSON.stringify({
						type: "webrtc/offer",
						value: e.sdp ?? ""
					}));
				} catch (e) {
					this.fail("WEBRTC_OFFER_ERROR", e instanceof Error ? e.message : "WebRTC Offer fehlgeschlagen.");
				}
			}
		}, r.onmessage = async (e) => {
			if (this.stopped || typeof e.data != "string") return;
			let t;
			try {
				t = JSON.parse(e.data);
			} catch {
				return;
			}
			if (t.type === "webrtc/answer" && typeof t.value == "string") try {
				await n.setRemoteDescription({
					type: "answer",
					sdp: t.value
				});
			} catch (e) {
				this.fail("WEBRTC_ANSWER_ERROR", e instanceof Error ? e.message : "Ungültige WebRTC-Answer.");
			}
			else if (t.type === "webrtc/candidate" && typeof t.value == "string") try {
				await n.addIceCandidate(t.value ? {
					candidate: t.value,
					sdpMid: "0",
					sdpMLineIndex: 0
				} : null);
			} catch {}
			else t.type === "error" && this.fail("WEBRTC_UPSTREAM_ERROR", t.value || "go2rtc WebRTC Fehler.");
		}, r.onerror = () => {
			this.stopped || (!this.firstFrameDelivered && !this.fallbackTried ? this.startHttpFallback() : this.firstFrameDelivered && this.ctx?.callbacks.onDisconnected("WebRTC-Signaling-WS getrennt."));
		}, r.onclose = () => {
			this.stopped || !this.firstFrameDelivered && !this.fallbackTried && this.startHttpFallback();
		};
	}
	async startHttpFallback() {
		if (this.stopped || this.fallbackTried || !this.ctx) return;
		if (this.fallbackTried = !0, this.wsTimer !== null && (clearTimeout(this.wsTimer), this.wsTimer = null), this.ws) {
			try {
				this.ws.onopen = null, this.ws.onmessage = null, this.ws.onerror = null, this.ws.onclose = null, this.ws.close();
			} catch {}
			this.ws = null;
		}
		this.setupFirstFrameWatchdog();
		let e;
		try {
			e = this.createPeerConnection();
		} catch (e) {
			this.fail("WEBRTC_INIT_ERROR", e instanceof Error ? e.message : "RTCPeerConnection Fehler.");
			return;
		}
		try {
			let t = await e.createOffer();
			if (this.stopped || !this.ctx || (await e.setLocalDescription(t), await this.waitForIceGathering(e, this.ctx.timings.iceGatheringCapMs), this.stopped || !this.ctx)) return;
			let n = e.localDescription?.sdp ?? t.sdp ?? "", r = await this.ctx.dataSource.sendWebRtcOffer(this.ctx.streamName, n);
			if (this.stopped || !this.ctx) return;
			await e.setRemoteDescription({
				type: "answer",
				sdp: r.sdp
			});
		} catch (e) {
			this.stopped || this.fail("WEBRTC_HTTP_FALLBACK_FAILED", e instanceof Error ? e.message : "WebRTC SDP Fallback fehlgeschlagen.");
		}
	}
	waitForIceGathering(e, t) {
		return e.iceGatheringState === "complete" ? Promise.resolve() : new Promise((n) => {
			let r = !1, i = () => {
				r || (r = !0, clearTimeout(o), e.removeEventListener?.("icegatheringstatechange", a), n());
			}, a = () => {
				e.iceGatheringState === "complete" && i();
			}, o = setTimeout(i, t);
			e.addEventListener?.("icegatheringstatechange", a);
		});
	}
	setupFirstFrameWatchdog() {
		this.firstFrameTimer !== null && clearTimeout(this.firstFrameTimer);
		let e = this.ctx?.timings.firstFrameTimeoutMs ?? 3e3;
		this.firstFrameTimer = setTimeout(() => {
			!this.stopped && !this.firstFrameDelivered && this.fail("WEBRTC_FIRST_FRAME_TIMEOUT", "WebRTC First-Frame Timeout.");
		}, e);
	}
	deliverFirstFrame() {
		if (this.stopped || this.firstFrameDelivered || !this.ctx) return;
		this.firstFrameDelivered = !0, this.firstFrameTimer !== null && (clearTimeout(this.firstFrameTimer), this.firstFrameTimer = null);
		let e = this.ctx.streamUrls?.capabilities, t = (this.pc?.getReceivers?.() ?? []).some((e) => e.track?.kind === "audio"), n = pt(this.ctx.streamUrls?.webrtc_ws_url) ?? (this.ctx.streamUrls?.expires_at ? this.ctx.streamUrls.expires_at * 1e3 : null);
		this.ctx.callbacks.onFirstFrame({
			hasAudioTrack: e ? e.audio : t,
			twoWayAudioSupported: !!e?.two_way_audio,
			audioCodec: e?.audio_codec ?? null,
			tokenExpiresAtMs: n
		});
	}
	fail(e, t) {
		if (this.stopped || !this.ctx) return;
		let n = this.ctx.callbacks;
		this.stop(), n.onError(e, t);
	}
	closePeerConnection() {
		if (this.pc) {
			try {
				this.pc.ontrack = null, this.pc.onicecandidate = null, this.pc.oniceconnectionstatechange = null;
				for (let e of this.pc.getSenders?.() ?? []) e.track?.stop();
				for (let e of this.pc.getReceivers?.() ?? []) e.track?.stop();
				this.pc.close();
			} catch {}
			this.pc = null, this.audioSender = null, this.mediaStream = null;
		}
	}
	clearIceGraceTimer() {
		this.iceGraceTimer !== null && (clearTimeout(this.iceGraceTimer), this.iceGraceTimer = null);
	}
	clearTimers() {
		this.wsTimer !== null && (clearTimeout(this.wsTimer), this.wsTimer = null), this.firstFrameTimer !== null && (clearTimeout(this.firstFrameTimer), this.firstFrameTimer = null), this.clearIceGraceTimer();
	}
}, s8 = class {
	constructor(e = {}) {
		this.supported = !1, this.transportKind = null, this.pttState = "idle", this.error = null, this.activeStream = null, this.sessionSeq = 0, this.supported = !!e.supported, this.transportKind = e.transportKind ?? null, this.binder = e.binder, this.ensureWebRtc = e.ensureWebRtc, this.onStateChange = e.onStateChange;
	}
	setSupported(e) {
		this.supported = e, !e && (this.activeStream || this.pttState === "acquiring" || this.pttState === "transmitting") ? this.stop() : this.emitState();
	}
	setTransportKind(e) {
		this.transportKind = e, e !== "webrtc" && (this.activeStream || this.pttState === "acquiring" || this.pttState === "transmitting") ? this.stop() : this.emitState();
	}
	isSecureContextOk() {
		return typeof window > "u" || window.isSecureContext !== !1;
	}
	hasGetUserMedia() {
		return typeof navigator < "u" && !!navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia == "function";
	}
	canTransmit() {
		return this.supported && this.isSecureContextOk() && this.hasGetUserMedia();
	}
	getDisabledReason() {
		return this.supported ? this.isSecureContextOk() ? this.hasGetUserMedia() ? null : "Mikrofon-API nicht verfügbar" : "HTTPS erforderlich für 2-Wege-Audio" : "Sprechfunk nicht unterstützt";
	}
	getState() {
		return {
			supported: this.supported,
			pttState: this.pttState,
			error: this.error,
			active: this.pttState === "transmitting"
		};
	}
	async start() {
		if (this.pttState === "transmitting" || this.pttState === "acquiring") return !0;
		let e = this.getDisabledReason();
		if (e !== null) return this.pttState = "error", this.error = e, this.emitState(), !1;
		let t = ++this.sessionSeq;
		if (this.pttState = "acquiring", this.error = null, this.emitState(), (this.transportKind !== null || this.ensureWebRtc) && this.transportKind !== "webrtc") {
			if (!this.ensureWebRtc) return t === this.sessionSeq && (this.pttState = "error", this.error = "2-Wege-Audio erfordert eine aktive WebRTC-Verbindung.", this.emitState()), !1;
			try {
				let e = await this.ensureWebRtc();
				if (t !== this.sessionSeq) return !1;
				if (!e) return this.pttState = "error", this.error = "WebRTC-Verbindung für 2-Wege-Audio fehlgeschlagen.", this.emitState(), !1;
			} catch (e) {
				return t === this.sessionSeq && (this.pttState = "error", this.error = e instanceof Error ? e.message : "WebRTC-Upgrade für 2-Wege-Audio fehlgeschlagen.", this.emitState()), !1;
			}
		}
		try {
			let e = await navigator.mediaDevices.getUserMedia({
				audio: {
					echoCancellation: !0,
					noiseSuppression: !0,
					autoGainControl: !0
				},
				video: !1
			});
			if (t !== this.sessionSeq) return c8(e), !1;
			this.activeStream = e;
			let [n] = e.getAudioTracks();
			if (!n) return await this.stopTracksOnly(), t === this.sessionSeq && (this.pttState = "error", this.error = "Kein Audio-Track vom Mikrofon erhalten.", this.emitState()), !1;
			if (this.binder && (await this.binder(n), t !== this.sessionSeq)) {
				await this.stopTracksOnly();
				try {
					await this.binder(null);
				} catch {}
				return !1;
			}
			return this.pttState = "transmitting", this.error = null, this.emitState(), !0;
		} catch (e) {
			return await this.stopTracksOnly(), t === this.sessionSeq && (this.pttState = "error", this.error = e instanceof Error ? e.message : "Mikrofon konnte nicht aktiviert werden.", this.emitState()), !1;
		}
	}
	async stop() {
		if (this.sessionSeq += 1, await this.stopTracksOnly(), this.binder) try {
			await this.binder(null);
		} catch {}
		this.pttState = "idle", this.error = null, this.emitState();
	}
	async toggle() {
		return this.pttState === "acquiring" || this.pttState === "transmitting" ? (await this.stop(), !1) : this.start();
	}
	dispose() {
		this.stop();
	}
	async stopTracksOnly() {
		this.activeStream &&= (c8(this.activeStream), null);
	}
	emitState() {
		this.onStateChange?.(this.getState());
	}
};
function c8(e) {
	for (let t of e.getTracks()) try {
		t.stop();
	} catch {}
}
// src/player/adaptive-player-engine.ts
function l8(e) {
	switch (e) {
		case "webrtc": return new o8();
		case "mse": return new sb();
		case "hls": return new nb();
		case "snapshot": return new cb();
	}
}
var u8 = class {
	constructor(e) {
		this.state = en(), this.listeners = /* @__PURE__ */ new Set(), this.startOpts = null, this.videoEl = null, this.activeTransport = null, this.vodTransport = null, this.vodOpts = null, this.cachedStreamUrls = null, this.runToken = 0, this.visible = !0, this.inViewport = !0, this.forceSnapshotOffline = !1, this.hiddenGraceTimer = null, this.stableResetTimer = null, this.autoUpgradeTimer = null, this.dataSource = e.dataSource, this.transportFactory = e.transportFactory ?? l8, this.vodTransportFactory = e.vodTransportFactory ?? (() => new a8()), this.allowedTransports = e.allowedTransports && e.allowedTransports.length > 0 ? e.allowedTransports : _t, this.onVodTimeUpdate = e.onVodTimeUpdate, this.timings = {
			...an,
			...e.timings
		}, this.backoff = new gt(e.backoffOptions), this.mseSupportDetector = e.mseSupportDetector ?? (() => ab() !== null), this.autoUpgradeIntervalMs = e.autoUpgradeIntervalMs ?? 6e4, this.hiddenGraceMs = e.hiddenGraceMs ?? 5e3, this.stableResetMs = e.stableResetMs ?? 5e3, this.twoWayAudio = new s8({
			supported: !1,
			binder: async (e) => {
				this.activeTransport?.attachPttTrack && await this.activeTransport.attachPttTrack(e);
			},
			ensureWebRtc: () => this.ensureWebRtcActive(),
			onStateChange: (e) => {
				this.dispatch({
					type: "SET_PTT",
					pttState: e.pttState,
					pttError: e.error
				});
			}
		});
	}
	getState() {
		return this.state;
	}
	getTwoWayAudioSession() {
		return this.twoWayAudio;
	}
	subscribe(e) {
		return this.listeners.add(e), () => {
			this.listeners.delete(e);
		};
	}
	attachVideoElement(e) {
		this.videoEl = e, e && (e.muted = this.state.muted);
	}
	start(e) {
		if (this.state.phase === "disposed") return;
		let t = this.startOpts;
		if (this.startOpts = { ...e }, e.hasPlaybackEvent) {
			this.stopVodTransport(), this.stopTransportAndTimers(), this.dispatch({ type: "PLAYBACK_CLIP" });
			return;
		}
		if (this.state.phase === "playback_vod" && t?.cameraName === e.cameraName) return;
		let n = !e.enabled || e.cameraFps <= 0;
		if (n && !this.forceSnapshotOffline) {
			this.stopTransportAndTimers(), this.dispatch({
				type: "OFFLINE",
				errorCode: e.enabled ? "CAMERA_NO_FPS" : "CAMERA_DISABLED",
				errorMessage: e.enabled ? "0.0 FPS (Timeout)" : "Kamera deaktiviert"
			});
			return;
		}
		if (!this.visible || !this.inViewport) {
			this.stopTransportAndTimers(), this.dispatch({ type: "PAUSED_HIDDEN" });
			return;
		}
		let r = tn(e.cameraName, e.go2rtcStreams ?? [], !!e.focused), i = t?.cameraName === e.cameraName && this.state.metrics.activeStreamName === r, a = this.state.phase === "connecting" || this.state.phase === "playing" || this.state.phase === "degraded_snapshot";
		if (i && a) return;
		this.cachedStreamUrls = null;
		let o = this.allowedTransports[0] ?? "webrtc";
		n && this.forceSnapshotOffline && this.allowedTransports.includes("snapshot") ? this.connectTransport("snapshot", !0) : this.connectTransport(o, !0);
	}
	reconnect(e = !0) {
		if (this.state.phase === "disposed" || !this.startOpts) return;
		this.forceSnapshotOffline = !1, this.backoff.reset();
		let t = this.allowedTransports[0] ?? "webrtc";
		e ? (this.cachedStreamUrls = null, this.dispatch({ type: "RESET_ATTEMPTS" }), this.connectTransport(t, !0)) : this.connectTransport(t, !1);
	}
	setMuted(e) {
		this.state.phase !== "disposed" && (this.dispatch({
			type: "SET_MUTED",
			muted: e
		}), this.videoEl && (this.videoEl.muted = e), this.activeTransport?.setMuted?.(e), this.vodTransport?.setMuted(e));
	}
	startVod(e) {
		if (this.state.phase === "disposed") return;
		if (this.stopTransportAndTimers(), this.vodOpts = { ...e }, !e.recordEnabled || !e.hasRecording) {
			this.stopVodTransport(), this.dispatch({
				type: "VOD_STATE_CHANGED",
				vodStatus: "gap",
				paused: e.paused,
				playbackRate: e.playbackRate,
				vodGapReason: e.recordEnabled ? "Keine Aufnahme für diesen Zeitpunkt" : "Aufnahmen deaktiviert"
			});
			return;
		}
		let t = ++this.runToken;
		this.vodTransport ||= this.vodTransportFactory(), this.vodTransport.startVod({
			cameraName: e.cameraName,
			videoEl: this.videoEl,
			dataSource: this.dataSource,
			timestamp: e.timestamp,
			paused: e.paused,
			playbackRate: e.playbackRate,
			muted: this.state.muted,
			callbacks: {
				onLoading: (n) => {
					this.isStale(t) || this.dispatch({
						type: "VOD_LOADING",
						cameraName: e.cameraName,
						window: n,
						paused: this.vodOpts?.paused ?? e.paused,
						playbackRate: this.vodOpts?.playbackRate ?? e.playbackRate
					});
				},
				onReady: (e) => {
					this.isStale(t) || this.dispatch({
						type: "VOD_READY",
						window: e.window,
						paused: this.vodOpts?.paused ?? e.paused,
						playbackRate: this.vodOpts?.playbackRate ?? e.playbackRate,
						tokenExpiresAtMs: e.tokenExpiresAtMs
					});
				},
				onTimeUpdate: (e) => {
					this.isStale(t) || this.onVodTimeUpdate?.(e);
				},
				onStatusChange: (e, n) => {
					this.isStale(t) || this.dispatch({
						type: "VOD_STATE_CHANGED",
						vodStatus: e,
						vodGapReason: n ?? null
					});
				},
				onError: (e, n) => {
					this.isStale(t) || this.dispatch({
						type: "VOD_STATE_CHANGED",
						vodStatus: "error",
						errorCode: e,
						errorMessage: n
					});
				},
				onTokenRefreshed: (e) => {
					this.isStale(t) || this.dispatch({
						type: "TOKEN_REFRESHED",
						tokenExpiresAtMs: e
					});
				}
			}
		});
	}
	seekVod(e, t, n) {
		if (this.state.phase === "disposed") return;
		let r = this.vodOpts?.cameraName ?? this.startOpts?.cameraName;
		r && (!n || !t ? (this.stopVodTransport(), this.dispatch({
			type: "VOD_STATE_CHANGED",
			vodStatus: "gap",
			vodGapReason: n ? "Keine Aufnahme für diesen Zeitpunkt" : "Aufnahmen deaktiviert"
		})) : !this.vodTransport || this.state.vodStatus === "gap" || this.state.vodStatus === "error" ? this.startVod({
			cameraName: r,
			timestamp: e,
			paused: this.vodOpts?.paused ?? this.state.vodPaused,
			playbackRate: this.vodOpts?.playbackRate ?? this.state.vodPlaybackRate,
			hasRecording: t,
			recordEnabled: n
		}) : (this.vodOpts &&= {
			...this.vodOpts,
			timestamp: e,
			hasRecording: t,
			recordEnabled: n
		}, this.vodTransport.seekTo(e)));
	}
	setVodPaused(e) {
		this.state.phase !== "disposed" && (this.vodOpts &&= {
			...this.vodOpts,
			paused: e
		}, this.vodTransport?.setPaused(e), this.state.phase === "playback_vod" && this.dispatch({
			type: "VOD_STATE_CHANGED",
			vodStatus: this.state.vodStatus === "gap" || this.state.vodStatus === "error" ? this.state.vodStatus : e ? "paused" : "playing",
			paused: e
		}));
	}
	setVodPlaybackRate(e) {
		this.state.phase !== "disposed" && (this.vodOpts &&= {
			...this.vodOpts,
			playbackRate: e
		}, this.vodTransport?.setPlaybackRate(e), this.state.phase === "playback_vod" && this.dispatch({
			type: "VOD_STATE_CHANGED",
			vodStatus: this.state.vodStatus,
			playbackRate: e
		}));
	}
	syncVodClock(e, t) {
		this.state.phase === "playback_vod" && this.vodTransport?.syncClock(e, t);
	}
	exitVodToLive() {
		if (this.state.phase !== "disposed" && (this.stopVodTransport(), this.vodOpts = null, this.videoEl && (this.videoEl.playbackRate = 1), this.cachedStreamUrls = null, this.backoff.reset(), this.dispatch({ type: "RESET_ATTEMPTS" }), this.startOpts)) {
			let e = {
				...this.startOpts,
				hasPlaybackEvent: !1
			};
			if (this.startOpts = e, (!e.enabled || e.cameraFps <= 0) && !this.forceSnapshotOffline) {
				this.dispatch({
					type: "OFFLINE",
					errorCode: e.enabled ? "CAMERA_NO_FPS" : "CAMERA_DISABLED",
					errorMessage: e.enabled ? "0.0 FPS (Timeout)" : "Kamera deaktiviert"
				});
				return;
			}
			let t = this.allowedTransports[0] ?? "webrtc";
			this.connectTransport(t, !0);
		}
	}
	setVisibility(e) {
		this.state.phase !== "disposed" && (this.visible = e, this.evaluateLifecyclePause());
	}
	setInViewport(e) {
		this.state.phase !== "disposed" && (this.inViewport = e, this.evaluateLifecyclePause());
	}
	setPlaybackEvent(e) {
		this.state.phase !== "disposed" && this.startOpts && this.start({
			...this.startOpts,
			hasPlaybackEvent: e
		});
	}
	startPtt() {
		return this.state.phase === "disposed" ? Promise.resolve(!1) : this.twoWayAudio.start();
	}
	stopPtt() {
		return this.twoWayAudio.stop();
	}
	togglePtt() {
		return this.state.phase === "disposed" ? Promise.resolve(!1) : this.twoWayAudio.toggle();
	}
	forceOfflineSnapshot() {
		this.state.phase !== "disposed" && this.startOpts && (this.forceSnapshotOffline = !0, this.dispatch({ type: "RESET_ATTEMPTS" }), this.connectTransport("snapshot", !0));
	}
	updateCameraHealth(e, t, n) {
		if (this.state.phase === "disposed" || !this.startOpts) return;
		let r = this.state.phase === "offline";
		this.startOpts = {
			...this.startOpts,
			enabled: e,
			cameraFps: t,
			recordEnabled: n
		}, !e || t <= 0 ? this.forceSnapshotOffline || (this.stopTransportAndTimers(), this.dispatch({
			type: "OFFLINE",
			errorCode: e ? "CAMERA_NO_FPS" : "CAMERA_DISABLED",
			errorMessage: e ? "0.0 FPS (Timeout)" : "Kamera deaktiviert"
		})) : r && this.state.phase !== "playback_vod" && (this.forceSnapshotOffline = !1, this.backoff.reset(), this.connectTransport(this.allowedTransports[0] ?? "webrtc", !0));
	}
	onNetworkOnline() {
		this.state.phase !== "disposed" && (this.backoff.reset(), this.state.phase === "reconnecting" || this.state.phase === "degraded_snapshot" || this.state.phase === "offline") && this.reconnect(!0);
	}
	dispose() {
		this.state.phase !== "disposed" && (this.runToken += 1, this.clearLifecycleTimers(), this.backoff.cancel(), this.stopVodTransport(), this.stopActiveTransport(), this.twoWayAudio.dispose(), this.dispatch({ type: "DISPOSE" }), this.listeners.clear());
	}
	evaluateLifecyclePause() {
		if (this.hiddenGraceTimer !== null && (clearTimeout(this.hiddenGraceTimer), this.hiddenGraceTimer = null), !(this.visible && this.inViewport)) {
			if (this.state.phase === "paused_hidden" || this.state.phase === "offline") return;
			this.hiddenGraceTimer = setTimeout(() => {
				this.hiddenGraceTimer = null, this.visible && this.inViewport || (this.stopTransportAndTimers(), this.dispatch({ type: "PAUSED_HIDDEN" }));
			}, this.hiddenGraceMs);
		} else this.state.phase === "paused_hidden" && this.startOpts && this.start(this.startOpts);
	}
	async connectTransport(e, t) {
		if (this.state.phase === "disposed" || !this.startOpts) return;
		let n = ++this.runToken;
		this.stopVodTransport(), this.stopActiveTransport(), this.clearStableAndUpgradeTimers(), t && this.dispatch({ type: "RESET_ATTEMPTS" });
		let r = this.startOpts, i = tn(r.cameraName, r.go2rtcStreams ?? [], !!r.focused);
		if (this.dispatch({
			type: "CONNECTING",
			transport: e,
			streamName: i
		}), this.twoWayAudio.setTransportKind(e), !this.cachedStreamUrls && e !== "hls") try {
			let e = await this.dataSource.getStreamUrls(i, r.cameraName);
			if (this.isStale(n)) return;
			this.cachedStreamUrls = e, e.capabilities && (this.twoWayAudio.setSupported(!!e.capabilities.two_way_audio), this.dispatch({
				type: "CAPABILITIES_UPDATED",
				hasAudioTrack: e.capabilities.audio,
				twoWayAudioSupported: e.capabilities.two_way_audio,
				audioCodec: e.capabilities.audio_codec,
				tokenExpiresAtMs: e.expires_at ? e.expires_at * 1e3 : null
			}));
		} catch {
			if (this.isStale(n)) return;
		}
		let a = Date.now(), o = this.transportFactory(e);
		this.activeTransport = o;
		try {
			await o.start({
				cameraName: r.cameraName,
				streamName: i,
				videoEl: this.videoEl,
				dataSource: this.dataSource,
				streamUrls: this.cachedStreamUrls,
				fallbackSnapshotUrl: r.fallbackSnapshotUrl ?? null,
				muted: this.state.muted,
				focused: !!r.focused,
				bbox: !!(r.bbox ?? !0),
				zones: !!(r.zones ?? !1),
				recordEnabled: r.recordEnabled,
				timings: this.timings,
				callbacks: {
					onFirstFrame: (t) => {
						if (this.isStale(n)) return;
						let i = Math.max(0, Date.now() - a);
						this.twoWayAudio.setTransportKind(e), t.twoWayAudioSupported !== void 0 && this.twoWayAudio.setSupported(t.twoWayAudioSupported), this.dispatch({
							type: "FIRST_FRAME",
							transport: e,
							firstFrameMs: i,
							hasAudioTrack: t.hasAudioTrack,
							twoWayAudioSupported: t.twoWayAudioSupported,
							audioCodec: t.audioCodec,
							tokenExpiresAtMs: t.tokenExpiresAtMs
						}), this.scheduleStableReset(), (e === "hls" || e === "snapshot") && r.focused && this.scheduleAutoUpgrade();
					},
					onSnapshotFrame: (e, t) => {
						this.isStale(n) || this.dispatch({
							type: "SNAPSHOT_FRAME",
							src: e,
							tokenExpiresAtMs: t
						});
					},
					onError: (t, r) => {
						this.isStale(n) || this.handleTransportError(e, t, r);
					},
					onDisconnected: (e) => {
						this.isStale(n) || this.handleTransportDisconnect(e);
					},
					onTokenRefreshed: (e) => {
						this.isStale(n) || (this.cachedStreamUrls = e, this.dispatch({
							type: "TOKEN_REFRESHED",
							tokenExpiresAtMs: e.expires_at ? e.expires_at * 1e3 : null
						}));
					}
				}
			});
		} catch (t) {
			if (this.isStale(n)) return;
			this.handleTransportError(e, "TRANSPORT_EXCEPTION", t instanceof Error ? t.message : "Transport Startfehler.");
		}
	}
	isStale(e) {
		return e !== this.runToken || this.state.phase === "disposed";
	}
	handleTransportError(e, t, n) {
		this.stopActiveTransport(), this.clearStableAndUpgradeTimers();
		let r = this.startOpts;
		if (!r) return;
		let i = nn(e, {
			mseSupported: this.mseSupportDetector(),
			recordEnabled: r.recordEnabled,
			attempted: this.state.attemptedTransports,
			allowedTransports: this.allowedTransports
		});
		i === null ? e === "snapshot" || this.forceSnapshotOffline ? this.dispatch({
			type: "OFFLINE",
			errorCode: t,
			errorMessage: n
		}) : this.scheduleBackoffReconnect(t, n) : this.connectTransport(i, !1);
	}
	handleTransportDisconnect(e) {
		this.stopActiveTransport(), this.clearStableAndUpgradeTimers(), this.scheduleBackoffReconnect("STREAM_DISCONNECTED", e);
	}
	scheduleBackoffReconnect(e, t) {
		let { attempt: n, delayMs: r } = this.backoff.schedule(() => {
			this.state.phase !== "disposed" && this.startOpts && (!this.visible || !this.inViewport ? this.dispatch({ type: "PAUSED_HIDDEN" }) : (this.cachedStreamUrls = null, this.dispatch({ type: "RESET_ATTEMPTS" }), this.connectTransport(this.allowedTransports[0] ?? "webrtc", !1)));
		});
		this.dispatch({
			type: "RECONNECTING",
			errorCode: e,
			errorMessage: t,
			attempt: n,
			delayMs: r,
			nowMs: Date.now()
		});
	}
	scheduleStableReset() {
		this.stableResetTimer !== null && clearTimeout(this.stableResetTimer), this.stableResetTimer = setTimeout(() => {
			this.stableResetTimer = null, this.backoff.reset();
		}, this.stableResetMs);
	}
	scheduleAutoUpgrade() {
		this.autoUpgradeTimer !== null && clearTimeout(this.autoUpgradeTimer), this.autoUpgradeTimer = setTimeout(() => {
			this.autoUpgradeTimer = null, this.state.phase !== "disposed" && this.startOpts?.focused && this.visible && this.inViewport && !this.forceSnapshotOffline && (this.state.activeTransport === "hls" || this.state.activeTransport === "snapshot") && (this.cachedStreamUrls = null, this.connectTransport(this.allowedTransports[0] ?? "webrtc", !0));
		}, this.autoUpgradeIntervalMs);
	}
	async ensureWebRtcActive() {
		return this.state.phase === "disposed" || !this.startOpts ? !1 : this.state.activeTransport === "webrtc" && this.state.phase === "playing" ? !0 : !this.visible || !this.inViewport ? !1 : (this.cachedStreamUrls = null, this.connectTransport("webrtc", !1), new Promise((e) => {
			let t = !1, n = Math.min(this.timings.firstFrameTimeoutMs, 3e3), r = (n) => {
				t || (t = !0, clearTimeout(a), i(), e(n));
			}, i = this.subscribe((e) => {
				e.activeTransport === "webrtc" && e.phase === "playing" ? r(!0) : (e.phase === "offline" || e.phase === "disposed" || e.phase === "paused_hidden" || e.activeTransport !== null && e.activeTransport !== "webrtc") && r(!1);
			}), a = setTimeout(() => r(!1), n);
		}));
	}
	stopVodTransport() {
		if (this.vodTransport) {
			try {
				this.vodTransport.stop();
			} catch {}
			this.vodTransport = null;
		}
	}
	stopActiveTransport() {
		if (this.twoWayAudio.setTransportKind(null), this.activeTransport) {
			try {
				this.activeTransport.stop();
			} catch {}
			this.activeTransport = null;
		}
	}
	stopTransportAndTimers() {
		this.runToken += 1, this.clearStableAndUpgradeTimers(), this.backoff.cancel(), this.stopActiveTransport();
	}
	clearStableAndUpgradeTimers() {
		this.stableResetTimer !== null && (clearTimeout(this.stableResetTimer), this.stableResetTimer = null), this.autoUpgradeTimer !== null && (clearTimeout(this.autoUpgradeTimer), this.autoUpgradeTimer = null);
	}
	clearLifecycleTimers() {
		this.clearStableAndUpgradeTimers(), this.hiddenGraceTimer !== null && (clearTimeout(this.hiddenGraceTimer), this.hiddenGraceTimer = null);
	}
	dispatch(e) {
		let t = rn(this.state, e);
		if (t !== this.state) {
			this.state = t;
			for (let e of this.listeners) e(this.state);
		}
	}
}, d8 = class {
	constructor(e, t) {
		this.unsubscribe = null, this.intersectionObserver = null, this.onVisibilityChange = () => {
			let e = document.visibilityState !== "hidden";
			e || this.engine.stopPtt(), this.engine.setVisibility(e);
		}, this.onWindowOnline = () => {
			this.engine.onNetworkOnline();
		}, this.host = e, this.engine = new u8(t), this.host.addController(this);
	}
	get state() {
		return this.engine.getState();
	}
	get twoWayAudio() {
		return this.engine.getTwoWayAudioSession();
	}
	hostConnected() {
		this.unsubscribe = this.engine.subscribe(() => {
			this.host.requestUpdate();
		}), typeof document < "u" && (document.addEventListener("visibilitychange", this.onVisibilityChange), this.engine.setVisibility(document.visibilityState !== "hidden")), typeof window < "u" && window.addEventListener("online", this.onWindowOnline), typeof IntersectionObserver < "u" && (this.intersectionObserver = new IntersectionObserver((e) => {
			let t = e[0];
			t && this.engine.setInViewport(t.isIntersecting);
		}, { threshold: .05 }), this.intersectionObserver.observe(this.host));
	}
	hostDisconnected() {
		this.unsubscribe?.(), this.unsubscribe = null, typeof document < "u" && document.removeEventListener("visibilitychange", this.onVisibilityChange), typeof window < "u" && window.removeEventListener("online", this.onWindowOnline), this.intersectionObserver &&= (this.intersectionObserver.disconnect(), null), this.engine.dispose();
	}
	attachVideoElement(e) {
		this.engine.attachVideoElement(e);
	}
	start(e) {
		this.engine.start(e);
	}
	reconnect(e = !0) {
		this.engine.reconnect(e);
	}
	setMuted(e) {
		this.engine.setMuted(e);
	}
	setPlaybackEvent(e) {
		this.engine.setPlaybackEvent(e);
	}
	startPtt() {
		return this.engine.startPtt();
	}
	stopPtt() {
		return this.engine.stopPtt();
	}
	togglePtt() {
		return this.engine.togglePtt();
	}
	forceOfflineSnapshot() {
		this.engine.forceOfflineSnapshot();
	}
	updateCameraHealth(e, t, n) {
		this.engine.updateCameraHealth(e, t, n);
	}
	startVod(e) {
		this.engine.startVod(e);
	}
	seekVod(e, t, n) {
		this.engine.seekVod(e, t, n);
	}
	setVodPaused(e) {
		this.engine.setVodPaused(e);
	}
	setVodPlaybackRate(e) {
		this.engine.setVodPlaybackRate(e);
	}
	syncVodClock(e, t) {
		this.engine.syncVodClock(e, t);
	}
	exitVodToLive() {
		this.engine.exitVodToLive();
	}
}, f8 = o`
  :host {
    --fs-bg-canvas: #0b0f17;
    --fs-bg-surface: #121824;
    --fs-bg-elevated: #1a2332;
    --fs-bg-hover: #222e42;
    --fs-glass-hud: rgba(5, 8, 15, 0.92);
    --fs-glass-border: rgba(255, 255, 255, 0.18);
    --fs-border-subtle: rgba(148, 163, 184, 0.18);
    --fs-border-hairline: rgba(255, 255, 255, 0.10);

    --fs-space-xs: 4px;
    --fs-space-sm: 6px;
    --fs-space-md: 8px;
    --fs-space-lg: 12px;

    --fs-text-primary: #ffffff;
    --fs-text-secondary: #e2e8f0;
    --fs-text-muted: #cbd5e1;

    --fs-accent-live: #34d399;
    --fs-accent-live-bg: rgba(4, 47, 36, 0.94);
    --fs-alert: #f87171;
    --fs-alert-bg: rgba(69, 10, 10, 0.95);
    --fs-detection: #fbbf24;
    --fs-detection-bg: rgba(69, 26, 3, 0.95);
    --fs-motion: #3b82f6;
    --fs-audio: #c084fc;
    --fs-audio-bg: rgba(59, 7, 100, 0.94);
    --fs-export: #22d3ee;

    --fs-radius-sm: 8px;
    --fs-radius-md: 12px;
    --fs-radius-lg: 16px;
    --fs-radius-pill: 999px;

    --fs-focus-ring: 2px solid #38bdf8;
    --fs-touch-min: 44px;

    color: var(--fs-text-primary);
    font-family: var(--paper-font-body1_-_font-family, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
    box-sizing: border-box;
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  @media (pointer: coarse), (max-width: 600px), (max-width: 820px) and (orientation: portrait) {
    :host {
      --fs-touch-min: 48px;
    }
  }

  .sr-only {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  .fs-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-inline-size: 36px;
    min-block-size: 36px;
    padding-inline: 11px;
    padding-block: 5px;
    border-radius: var(--fs-radius-sm);
    border: 1px solid rgba(255, 255, 255, 0.10);
    background: rgba(255, 255, 255, 0.06);
    color: var(--fs-text-primary);
    font-size: 0.82rem;
    font-weight: 600;
    line-height: 1.2;
    cursor: pointer;
    user-select: none;
    white-space: nowrap;
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
  }

  @media (prefers-reduced-motion: no-preference) {
    .fs-btn {
      transition: background-color 140ms ease, border-color 140ms ease, transform 100ms ease;
    }
  }

  @media (hover: hover) {
    .fs-btn:hover:not([aria-disabled="true"]):not(:disabled) {
      background: rgba(255, 255, 255, 0.12);
      border-color: rgba(255, 255, 255, 0.22);
    }
  }

  .fs-btn:focus-visible {
    outline: var(--fs-focus-ring);
    outline-offset: 2px;
    box-shadow: 0 0 0 4px #05080f;
  }

  .fs-btn[aria-pressed="true"] {
    background: rgba(16, 185, 129, 0.16);
    border: 1px solid rgba(52, 211, 153, 0.42);
    color: #ecfdf5;
  }

  .fs-btn--primary {
    background: rgba(8, 51, 68, 0.94);
    border-color: #22d3ee;
    color: #ecfeff;
  }

  .fs-btn--danger {
    background: rgba(69, 10, 10, 0.95);
    border-color: #f87171;
    color: #fff1f2;
  }

  .fs-btn--ptt-active {
    background: rgba(59, 7, 100, 0.94);
    border: 2px solid #c084fc;
    color: #faf5ff;
  }

  .fs-btn--compact {
    min-inline-size: 32px;
    min-block-size: 32px;
    padding-inline: 8px;
    padding-block: 4px;
    font-size: 0.76rem;
    border-radius: 7px;
  }

  @media (pointer: coarse), (max-width: 600px) {
    .fs-btn--compact {
      min-inline-size: 36px;
      min-block-size: 36px;
    }
  }

  .fs-btn--subtle {
    border: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.05);
    color: var(--fs-text-secondary);
    min-block-size: 32px;
    padding-inline: 10px;
    padding-block: 4px;
    font-size: 0.78rem;
  }

  .fs-chip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-block-size: 28px;
    padding: 3px 10px;
    border-radius: var(--fs-radius-pill);
    border: 1px solid rgba(255, 255, 255, 0.10);
    background: rgba(255, 255, 255, 0.05);
    color: var(--fs-text-secondary);
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.2;
    cursor: pointer;
    user-select: none;
    white-space: nowrap;
  }

  @media (pointer: coarse), (max-width: 600px) {
    .fs-chip {
      min-block-size: 32px;
    }
  }

  .fs-chip:focus-visible {
    outline: var(--fs-focus-ring);
    outline-offset: 2px;
  }

  .fs-chip[aria-pressed="true"] {
    background: rgba(16, 185, 129, 0.16);
    border-color: rgba(52, 211, 153, 0.42);
    color: #ecfdf5;
  }

  @media (hover: hover) {
    .fs-chip:hover:not(:disabled) {
      background: var(--fs-bg-hover);
      border-color: rgba(255, 255, 255, 0.3);
    }
  }

  .fs-segmented {
    display: inline-flex;
    align-items: center;
    padding: 3px;
    border-radius: 10px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.04);
    gap: 2px;
    max-inline-size: 100%;
  }

  .fs-segmented__btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-block-size: 28px;
    padding: 4px 10px;
    border-radius: 7px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--fs-text-muted);
    font-size: 0.78rem;
    font-weight: 600;
    line-height: 1.2;
    cursor: pointer;
    white-space: nowrap;
  }

  @media (pointer: coarse), (max-width: 600px) {
    .fs-segmented__btn {
      min-block-size: 32px;
    }
  }

  .fs-segmented__btn:focus-visible {
    outline: var(--fs-focus-ring);
    outline-offset: 1px;
  }

  .fs-segmented__btn[aria-pressed="true"],
  .fs-segmented__btn[aria-selected="true"] {
    background: rgba(255, 255, 255, 0.12);
    border-color: rgba(255, 255, 255, 0.14);
    color: #ffffff;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
  }

  /* Never lower opacity below 1 on HUD buttons; keeps >= 7:1 over bright frames. */
  .fs-btn[aria-disabled="true"],
  .fs-btn:disabled {
    opacity: 1;
    background: rgba(15, 23, 42, 0.94);
    border: 1px dashed #64748b;
    color: #cbd5e1;
    cursor: not-allowed;
  }

  .fs-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: var(--fs-radius-pill);
    border: 1px solid var(--fs-glass-border);
    background: var(--fs-glass-hud);
    color: var(--fs-text-primary);
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9);
  }

  .fs-pill--live {
    border-color: #34d399;
    background: rgba(4, 47, 36, 0.94);
    color: #ecfdf5;
  }

  .fs-pill--alert,
  .fs-pill--offline {
    border-color: #f87171;
    background: rgba(69, 10, 10, 0.95);
    color: #fff1f2;
  }

  .fs-pill--detection {
    border-color: #fbbf24;
    background: rgba(69, 26, 3, 0.95);
    color: #fef3c7;
  }

  .fs-pill--audio {
    border-color: #c084fc;
    background: rgba(59, 7, 100, 0.94);
    color: #faf5ff;
  }

  .fs-pill--vod {
    border-color: #22d3ee;
    background: rgba(8, 51, 68, 0.94);
    color: #ecfeff;
  }

  .fs-dot {
    display: inline-block;
    inline-size: 8px;
    block-size: 8px;
    border-radius: 50%;
    background: currentColor;
  }

  .fs-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 12px;
    border-radius: var(--fs-radius-sm);
    border: 1px solid #f87171;
    background: rgba(69, 10, 10, 0.95);
    color: #fff1f2;
    font-size: 0.84rem;
    font-weight: 600;
    min-inline-size: 0;
    max-inline-size: 100%;
    word-break: break-word;
  }

  .fs-banner--warning {
    border-color: #fbbf24;
    background: rgba(69, 26, 3, 0.95);
    color: #fef3c7;
  }

  @media (forced-colors: active) {
    .fs-btn,
    .fs-pill,
    .fs-banner {
      border: 2px solid ButtonText;
      forced-color-adjust: none;
    }

    .fs-btn[aria-pressed="true"],
    .fs-btn--ptt-active {
      background: Highlight;
      color: HighlightText;
    }
  }
`;
// src/utils/toolbar-nav.ts
function p8(e) {
	let t = e.currentTarget;
	if (!t) return;
	let n = Array.from(t.querySelectorAll("button"));
	if (n.length === 0) return;
	let r = t.getRootNode().activeElement, i = n.indexOf(r);
	if (i === -1) return;
	let a = t.getAttribute("aria-orientation") === "vertical", o = a ? "ArrowDown" : "ArrowRight", s = a ? "ArrowUp" : "ArrowLeft", c = null;
	e.key === o ? c = (i + 1) % n.length : e.key === s ? c = (i - 1 + n.length) % n.length : e.key === "Home" ? c = 0 : e.key === "End" && (c = n.length - 1), c !== null && (e.preventDefault(), n.forEach((e, t) => {
		e.tabIndex = t === c ? 0 : -1;
	}), n[c].focus());
}
function m8(e) {
	let t = e.currentTarget, n = e.target;
	if (!t || !n || n.tagName !== "BUTTON") return;
	let r = Array.from(t.querySelectorAll("button"));
	r.includes(n) && r.forEach((e) => {
		e.tabIndex = e === n ? 0 : -1;
	});
}
// src/utils/format.ts
function h8(e) {
	return !e || !Number.isFinite(e) ? "--:--:--" : (/* @__PURE__ */ new Date(e * 1e3)).toLocaleTimeString("de-DE", {
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit"
	});
}
function g8(e) {
	return !e || !Number.isFinite(e) ? "unbekannt" : `${(/* @__PURE__ */ new Date(e * 1e3)).toLocaleDateString("de-DE", {
		day: "2-digit",
		month: "2-digit"
	})} ${h8(e)}`;
}
function _8(e, t) {
	if (!t || t <= e) return "laufend";
	let n = Math.round(t - e);
	return n < 60 ? `${n}s` : `${Math.floor(n / 60)}m ${(n % 60).toString().padStart(2, "0")}s`;
}
function ex(e) {
	if (typeof e != "number" || !Number.isFinite(e) || e <= 0) return "";
	let t = Math.round(e <= 1 ? e * 100 : e);
	return `${Math.min(100, Math.max(0, t))}%`;
}
function tx(e) {
	if (!e || !Number.isFinite(e) || e < 0) return "--";
	let t = Math.floor(e / 86400), n = Math.floor(e % 86400 / 3600), r = Math.floor(e % 3600 / 60);
	return t > 0 ? `${t}d ${n}h` : n > 0 ? `${n}h ${r}m` : `${r}m`;
}
function nx(e) {
	if (!e || Object.keys(e).length === 0) return {
		maxUsedPercent: 0,
		usedGiB: 0,
		totalGiB: 0,
		criticalMount: null,
		level: "ok"
	};
	let t = 0, n = 0, r = 0, i = null;
	for (let [a, o] of Object.entries(e)) {
		let e = Number(o?.total ?? 0), s = Number(o?.used ?? 0);
		if (e <= 0) continue;
		let c = s / e * 100;
		c >= t && (t = c, n = s >= 1e9 ? s / 1024 ** 3 : s / 1024, r = e >= 1e9 ? e / 1024 ** 3 : e / 1024, i = a);
	}
	let a = Math.round(t * 10) / 10, o = a >= 90 ? "critical" : a >= 85 ? "warning" : "ok";
	return {
		maxUsedPercent: a,
		usedGiB: Math.round(n * 10) / 10,
		totalGiB: Math.round(r * 10) / 10,
		criticalMount: i,
		level: o
	};
}
// src/components/fs-quick-toggles.ts
var rx = {
	detect: {
		label: "Detect",
		icon: "◉",
		read: (e) => e.detect_enabled
	},
	record: {
		label: "Record",
		icon: "⏺",
		read: (e) => e.record_enabled
	},
	snapshots: {
		label: "Snapshots",
		icon: "📷",
		read: (e) => e.snapshots_enabled
	},
	audio: {
		label: "Audio",
		icon: "🔊",
		read: (e) => e.audio_enabled
	},
	alerts: {
		label: "Alerts",
		icon: "🔔",
		read: (e) => !!(e.review_alerts_enabled ?? !0)
	}
}, ix = [
	"detect",
	"record",
	"snapshots",
	"audio",
	"alerts"
], ax = {
	detect: "detect_enabled",
	record: "record_enabled",
	snapshots: "snapshots_enabled",
	audio: "audio_enabled",
	alerts: "review_alerts_enabled"
};
function ox(e, t, n) {
	let r = ax[t];
	return {
		...e,
		[r]: n
	};
}
var sx = class extends I {
	static {
		this.properties = {
			camera: { type: Object },
			isAdmin: { type: Boolean },
			features: { type: Array },
			onToggle: { attribute: !1 },
			pending: {
				type: Object,
				state: !0
			},
			optimistic: {
				type: Object,
				state: !0
			},
			errorMessage: {
				type: String,
				state: !0
			}
		};
	}
	constructor() {
		super(), this.camera = null, this.isAdmin = !1, this.features = [...ix], this.onToggle = void 0, this.pending = {}, this.optimistic = {}, this.errorMessage = null;
	}
	static {
		this.styles = [f8, o`
      :host {
        display: block;
      }

      .toggle-bar {
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        scrollbar-width: none;
        align-items: center;
        gap: 4px;
        padding: 4px 8px;
        background: rgba(10, 14, 22, 0.88);
        border-block-start: 1px solid rgba(255, 255, 255, 0.06);
      }

      .toggle-bar::-webkit-scrollbar {
        display: none;
      }

      .qt-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        min-inline-size: auto;
        min-block-size: 26px;
        padding: 3px 8px;
        border-radius: var(--fs-radius-pill);
        border: 1px solid rgba(255, 255, 255, 0.08);
        background: rgba(255, 255, 255, 0.05);
        color: #cbd5e1;
        font-size: 0.72rem;
        font-weight: 600;
        line-height: 1.2;
        cursor: pointer;
        user-select: none;
        white-space: nowrap;
        flex-shrink: 0;
      }

      .qt-dot {
        inline-size: 6px;
        block-size: 6px;
        border-radius: 50%;
        background: #64748b;
        flex-shrink: 0;
      }

      .qt-btn[aria-pressed="true"] {
        background: rgba(16, 185, 129, 0.16);
        border: 1px solid rgba(52, 211, 153, 0.36);
        color: #ecfdf5;
      }

      .qt-btn[aria-pressed="true"] .qt-dot {
        background: #34d399;
      }

      .qt-btn[aria-disabled="true"] {
        opacity: 1;
        background: rgba(15, 23, 42, 0.72);
        border: 1px dashed rgba(100, 116, 139, 0.6);
        color: #94a3b8;
        cursor: not-allowed;
      }

      .qt-btn:focus-visible {
        outline: var(--fs-focus-ring);
        outline-offset: 2px;
      }

      .qt-state {
        font-size: 0.7rem;
        letter-spacing: 0.03em;
      }

      .qt-error {
        padding: 4px 10px;
        background: rgba(69, 10, 10, 0.95);
        color: #fff1f2;
        font-size: 0.76rem;
        font-weight: 600;
        border-block-start: 1px solid #f87171;
      }
    `];
	}
	getEffectiveState(e) {
		return this.camera ? e in this.optimistic && this.optimistic[e] !== void 0 ? !!this.optimistic[e] : rx[e].read(this.camera) : !1;
	}
	async handleToggleClick(e) {
		if (!this.camera || this.pending[e]) return;
		if (!this.isAdmin) {
			this.errorMessage = "Nur Administratoren können Kamera-Toggles ändern.";
			return;
		}
		let t = this.camera.name, n = !this.getEffectiveState(e);
		if (this.errorMessage = null, this.optimistic = {
			...this.optimistic,
			[e]: n
		}, this.pending = {
			...this.pending,
			[e]: !0
		}, !this.onToggle) {
			let r = { ...this.pending };
			delete r[e], this.pending = r, this.dispatchEvent(new CustomEvent("fs-camera-toggle", {
				detail: {
					camera: t,
					feature: e,
					enabled: n
				},
				bubbles: !0,
				composed: !0
			}));
		} else try {
			await this.onToggle(e, n);
			let r = { ...this.optimistic };
			delete r[e], this.optimistic = r, this.dispatchEvent(new CustomEvent("fs-camera-toggle", {
				detail: {
					camera: t,
					feature: e,
					enabled: n
				},
				bubbles: !0,
				composed: !0
			}));
		} catch (t) {
			let n = { ...this.optimistic };
			delete n[e], this.optimistic = n, this.errorMessage = t instanceof Error ? t.message : `${rx[e].label}-Toggle fehlgeschlagen.`;
		} finally {
			let t = { ...this.pending };
			delete t[e], this.pending = t;
		}
	}
	render() {
		if (!this.camera) return F;
		let e = this.camera;
		return P`
      <div
        class="toggle-bar"
        role="toolbar"
        aria-label=${`Schnellschalter ${e.name}`}
        @keydown=${p8}
        @focusin=${m8}
      >
        ${this.features.map((t, n) => {
			let r = rx[t], i = this.getEffectiveState(t), a = !!this.pending[t], o = a ? "…" : i ? "EIN" : "AUS";
			return P`
            <button
              type="button"
              class="qt-btn"
              data-feature=${t}
              tabindex=${n === 0 ? "0" : "-1"}
              aria-pressed=${i ? "true" : "false"}
              aria-disabled=${!this.isAdmin || a ? "true" : "false"}
              aria-label=${`${r.label} ${o} — ${e.name}`}
              title=${this.isAdmin ? `${r.label} umschalten` : `${r.label} (Admin erforderlich)`}
              @click=${() => {
				this.handleToggleClick(t);
			}}
            >
              <span class="qt-dot" aria-hidden="true"></span>
              <span>${r.label}</span>
              ${a ? P`<span class="qt-state">…</span>` : F}
            </button>
          `;
		})}
      </div>
      ${this.errorMessage ? P`
            <div class="qt-error" role="alert" aria-live="assertive">
              ${this.errorMessage}
            </div>
          ` : F}
    `;
	}
};
customElements.get("fs-quick-toggles") || customElements.define("fs-quick-toggles", sx);
// src/components/fs-zone-overlay.ts
function cx(e, t, n) {
	return Math.max(t, Math.min(n, e));
}
function lx(e) {
	if (e.length === 0) return [500, 500];
	let t = e.map(([e, t]) => [e * 1e3, t * 1e3]);
	if (t.length < 3) {
		let e = t.reduce((e, [t]) => e + t, 0) / t.length, n = t.reduce((e, [, t]) => e + t, 0) / t.length;
		return [Math.round(cx(e, 80, 920)), Math.round(cx(n, 50, 950))];
	}
	let n = 0, r = 0, i = 0, a, o;
	for (let e = 0; e < t.length; e += 1) {
		let [a, o] = t[e], [s, c] = t[(e + 1) % t.length], l = a * c - s * o;
		n += l, r += (a + s) * l, i += (o + c) * l;
	}
	return Math.abs(n) < 1e-6 ? (a = t.reduce((e, [t]) => e + t, 0) / t.length, o = t.reduce((e, [, t]) => e + t, 0) / t.length) : (a = r / (3 * n), o = i / (3 * n)), [Math.round(cx(a, 80, 920)), Math.round(cx(o, 50, 950))];
}
var ux = class extends I {
	static {
		this.properties = {
			camera: { type: String },
			zones: { type: Array },
			activeZone: { type: String },
			highlightedZones: { type: Array },
			visible: { type: Boolean }
		};
	}
	constructor() {
		super(), this.camera = "", this.zones = [], this.activeZone = null, this.highlightedZones = [], this.visible = !1;
	}
	static {
		this.styles = o`
    :host {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 2;
      display: block;
    }

    svg {
      display: block;
      inline-size: 100%;
      block-size: 100%;
    }

    .zone-group {
      pointer-events: auto;
      cursor: pointer;
      outline: none;
    }

    .zone-group:focus-visible .zone-stroke {
      stroke: #38bdf8;
      stroke-width: 7;
    }

    .zone-label-bg {
      fill: rgba(5, 8, 15, 0.94);
    }

    .zone-label-text {
      fill: #ffffff;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 24px;
      font-weight: 700;
      letter-spacing: 0.02em;
    }

    @media (prefers-reduced-motion: no-preference) {
      @keyframes fsZonePulse {
        0%,
        100% {
          opacity: 1;
        }
        50% {
          opacity: 0.55;
        }
      }

      .zone-group--live .zone-stroke {
        animation: fsZonePulse 1.4s ease-in-out infinite;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .zone-group--live .zone-halo {
        stroke: #fbbf24;
        stroke-width: 10;
      }
    }

    @media (forced-colors: active) {
      .zone-stroke {
        stroke: Highlight;
        forced-color-adjust: none;
      }

      .zone-label-bg {
        fill: Canvas;
        stroke: ButtonText;
        forced-color-adjust: none;
      }

      .zone-label-text {
        fill: ButtonText;
      }
    }
  `;
	}
	emitZoneToggle(e, t) {
		this.dispatchEvent(new CustomEvent("fs-zone-select", {
			detail: {
				camera: this.camera,
				zone: e,
				selected: !t
			},
			bubbles: !0,
			composed: !0
		}));
	}
	handleZoneKeydown(e, t, n) {
		(e.key === "Enter" || e.key === " ") && (e.preventDefault(), this.emitZoneToggle(t, n));
	}
	render() {
		if (!this.visible || !Array.isArray(this.zones) || this.zones.length === 0) return F;
		let e = this.zones.filter((e) => e.points.length >= 3);
		if (e.length === 0) return F;
		let t = new Set(this.highlightedZones ?? []);
		return P`
      <svg
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        role="group"
        aria-label=${this.camera ? `Zonen ${this.camera}` : "Kamerazonen"}
      >
        ${e.map((e) => {
			let [n, r, i] = e.color, a = this.activeZone === e.name, o = t.has(e.name), s = e.points.map(([e, t]) => [Math.round(e * 1e3), Math.round(t * 1e3)]), c = s.map(([e, t]) => `${e},${t}`).join(" "), l = `${s.map(([e, t], n) => `${n === 0 ? "M" : "L"}${e},${t}`).join(" ")} Z`, [u, d] = lx(e.points), f = Math.max(110, e.name.length * 16 + 28), p = e.objects.length > 0 ? ` (${e.objects.join(", ")})` : "";
			return fe`
            <g
              class=${[
				"zone-group",
				a ? "zone-group--selected" : "",
				o ? "zone-group--live" : ""
			].filter(Boolean).join(" ")}
              role="button"
              tabindex="0"
              data-zone=${e.name}
              aria-pressed=${a ? "true" : "false"}
              aria-label=${`Zone ${e.name}${p}`}
              @click=${() => this.emitZoneToggle(e.name, a)}
              @keydown=${(t) => this.handleZoneKeydown(t, e.name, a)}
            >
              <path
                class="zone-halo"
                d=${l}
                fill="none"
                stroke="#05080f"
                stroke-width="8"
                vector-effect="non-scaling-stroke"
              ></path>
              <polygon
                class="zone-stroke"
                data-zone=${e.name}
                points=${c}
                fill=${`rgba(${n}, ${r}, ${i}, ${a ? .36 : o ? .28 : .18})`}
                stroke=${`rgb(${n}, ${r}, ${i})`}
                stroke-width=${a || o ? "6" : "4"}
                vector-effect="non-scaling-stroke"
              ></polygon>
              <rect
                class="zone-label-bg"
                x=${u - f / 2}
                y=${d - 19}
                width=${f}
                height=${38}
                rx="8"
                stroke=${`rgb(${n}, ${r}, ${i})`}
                stroke-width="2"
              ></rect>
              <text
                class="zone-label-text"
                x=${u}
                y=${d}
                text-anchor="middle"
                dominant-baseline="central"
              >
                ${e.name}
              </text>
            </g>
          `;
		})}
      </svg>
    `;
	}
};
customElements.get("fs-zone-overlay") || customElements.define("fs-zone-overlay", ux);
// src/components/fs-camera-tile.ts
var dx = [...ix], fx = 6e4, px = class extends I {
	static {
		this.properties = {
			hass: { type: Object },
			camera: { type: Object },
			go2rtcStreams: { type: Array },
			focused: { type: Boolean },
			playbackEvent: { type: Object },
			playbackMode: { type: String },
			vodTimestamp: { type: Number },
			vodPaused: { type: Boolean },
			vodPlaybackRate: { type: Number },
			vodSeekSeq: { type: Number },
			isSyncLeader: { type: Boolean },
			hasRecordingAtTimestamp: { type: Boolean },
			selectedZone: { type: String },
			highlightedZones: { type: Array },
			aiBadges: { type: Array },
			liveState: { type: Object },
			showPtz: {
				type: Boolean,
				state: !0
			},
			showZones: {
				type: Boolean,
				state: !0
			},
			forceSnapshotWhenOffline: {
				type: Boolean,
				state: !0
			},
			snapshotTick: {
				type: Number,
				state: !0
			},
			activeBbox: {
				type: Boolean,
				state: !0
			},
			localMuted: {
				type: Boolean,
				state: !0
			},
			ptzInfo: {
				type: Object,
				state: !0
			},
			ptzLoading: {
				type: Boolean,
				state: !0
			},
			ptzError: {
				type: String,
				state: !0
			}
		};
	}
	constructor() {
		super(), this.refreshTimer = null, this.ptzAutoStopTimer = null, this.ptzPointerActive = !1, this.suppressNextPtzClick = !1, this.ptzInfoCache = /* @__PURE__ */ new Map(), this.blurHandler = () => {
			this.playerController.stopPtt();
		}, this.visibilityHandler = () => {
			document.visibilityState === "hidden" ? this.stopRefreshTimer() : this.hass || this.startRefreshTimer();
		}, this.dataSourceProxy = {
			getStreamUrls: (e, t) => this.hass ? new mt(this.hass).getStreamUrls(e, t) : Promise.reject(/* @__PURE__ */ Error("HomeAssistant connection unavailable")),
			sendWebRtcOffer: (e, t) => this.hass ? new mt(this.hass).sendWebRtcOffer(e, t) : Promise.reject(/* @__PURE__ */ Error("HomeAssistant connection unavailable")),
			getVodUrl: (e, t, n) => this.hass ? new mt(this.hass).getVodUrl(e, t, n) : Promise.reject(/* @__PURE__ */ Error("HomeAssistant connection unavailable"))
		}, this.handleQuickToggle = async (e, t) => {
			if (!this.hass || !this.camera) throw Error("Keine Home-Assistant-Verbindung aktiv.");
			await new mt(this.hass).toggleCameraFeature(this.camera.name, e, t);
		}, this.hass = void 0, this.camera = null, this.go2rtcStreams = [], this.focused = !1, this.playbackEvent = null, this.playbackMode = "live", this.vodTimestamp = 0, this.vodPaused = !1, this.vodPlaybackRate = 1, this.vodSeekSeq = 0, this.isSyncLeader = !1, this.hasRecordingAtTimestamp = !0, this.selectedZone = null, this.highlightedZones = [], this.aiBadges = [], this.liveState = null, this.showPtz = !1, this.showZones = !1, this.forceSnapshotWhenOffline = !1, this.snapshotTick = 0, this.activeBbox = !0, this.localMuted = !0, this.ptzInfo = null, this.ptzLoading = !1, this.ptzError = null, this.playerController = new d8(this, {
			dataSource: this.dataSourceProxy,
			onVodTimeUpdate: (e) => {
				this.isSyncLeader && this.playbackMode === "vod" && this.camera && this.dispatchEvent(new CustomEvent("fs-playback-timeupdate", {
					detail: {
						camera: this.camera.name,
						timestamp: e
					},
					bubbles: !0,
					composed: !0
				}));
			}
		});
	}
	static {
		this.styles = [f8, o`
      :host {
        display: block;
        container: camtile / inline-size;
      }

      .tile {
        position: relative;
        display: flex;
        flex-direction: column;
        border-radius: var(--fs-radius-sm);
        border: 1px solid rgba(255, 255, 255, 0.08);
        background: #05080f;
        overflow: clip;
      }

      .tile--focused {
        border-color: var(--fs-export);
        box-shadow: 0 0 0 1px rgba(6, 182, 212, 0.5);
      }

      .viewport {
        position: relative;
        aspect-ratio: 16 / 9;
        inline-size: 100%;
        background: #05080f;
        display: grid;
        place-items: center;
      }

      .media {
        display: block;
        inline-size: 100%;
        block-size: 100%;
        object-fit: cover;
        background: #05080f;
      }

      .hud-top {
        position: absolute;
        inset-block-start: 0;
        inset-inline: 0;
        padding: 6px 8px;
        background: linear-gradient(to bottom, rgba(5, 8, 15, 0.78), transparent);
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        pointer-events: none;
        z-index: 3;
      }

      .hud-top > * {
        pointer-events: auto;
      }

      .hud-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }

      .hud-ai-badges {
        position: absolute;
        inset-block-end: 10px;
        inset-inline-start: 10px;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        max-inline-size: calc(100% - 20px);
        pointer-events: none;
        z-index: 3;
      }

      .zones-overlay {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 2;
      }

      .zones-badges {
        position: absolute;
        inset-block-end: 10px;
        inset-inline-start: 10px;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        z-index: 3;
        pointer-events: none;
      }

      .offline-overlay {
        position: absolute;
        inset: 0;
        z-index: 2;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
        padding: 16px;
        text-align: center;
        background: linear-gradient(
          180deg,
          rgba(15, 23, 42, 0.92),
          rgba(10, 14, 22, 0.96)
        );
      }

      .offline-title {
        font-size: 1rem;
        font-weight: 700;
        color: #fecaca;
      }

      .offline-sub {
        font-size: 0.82rem;
        color: var(--fs-text-secondary);
        max-inline-size: 38ch;
      }

      .offline-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        justify-content: center;
      }

      .vod-gap-overlay {
        position: absolute;
        inset: 0;
        z-index: 2;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
        padding: 16px;
        text-align: center;
        background: rgba(5, 8, 15, 0.88);
        color: var(--fs-text-primary);
      }

      .ptz-overlay {
        position: absolute;
        inset-block-end: 10px;
        inset-inline-end: 10px;
        z-index: 4;
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px;
        border-radius: var(--fs-radius-md);
        border: 1px solid var(--fs-glass-border);
        background: var(--fs-glass-hud);
        -webkit-backdrop-filter: blur(12px);
        backdrop-filter: blur(12px);
      }

      .ptz-grid {
        display: grid;
        grid-template-columns: repeat(3, var(--fs-touch-min));
        gap: 4px;
        justify-items: center;
      }

      .ptz-zoom-row,
      .ptz-presets {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        justify-content: center;
      }

      .ptz-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        font-size: 0.78rem;
        font-weight: 700;
        color: var(--fs-text-secondary);
      }

      .ptz-header-actions {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .ptz-status {
        max-inline-size: 24ch;
        font-size: 0.78rem;
        color: var(--fs-text-secondary);
        text-align: center;
      }

      .ptt-error-bar {
        padding: 4px 10px;
        background: rgba(69, 10, 10, 0.95);
        color: #fff1f2;
        border-block-start: 1px solid #f87171;
        font-size: 0.76rem;
        font-weight: 600;
      }

      .dock {
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        scrollbar-width: none;
        align-items: center;
        gap: 3px;
        padding: 4px 8px;
        background: rgba(10, 14, 22, 0.92);
        border-block-start: 1px solid rgba(255, 255, 255, 0.06);
      }

      .dock::-webkit-scrollbar {
        display: none;
      }

      .dock .fs-btn--compact {
        background: transparent;
        border-color: transparent;
        min-inline-size: 30px;
        min-block-size: 30px;
        padding-inline: 7px;
        flex-shrink: 0;
      }

      .dock .fs-btn--compact[aria-pressed="true"] {
        background: rgba(16, 185, 129, 0.16);
        border-color: rgba(52, 211, 153, 0.36);
      }

      .dock .fs-btn--compact:hover:not([aria-disabled="true"]):not(:disabled) {
        background: rgba(255, 255, 255, 0.09);
        border-color: rgba(255, 255, 255, 0.12);
      }

      .dock-spacer {
        margin-inline-start: auto;
      }

      @container camtile (inline-size < 420px) {
        .btn-label {
          position: absolute;
          inline-size: 1px;
          block-size: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip-path: inset(50%);
          white-space: nowrap;
          border: 0;
        }
      }
    `];
	}
	connectedCallback() {
		super.connectedCallback(), document.addEventListener("visibilitychange", this.visibilityHandler), window.addEventListener("blur", this.blurHandler), this.hass || this.startRefreshTimer();
	}
	disconnectedCallback() {
		document.removeEventListener("visibilitychange", this.visibilityHandler), window.removeEventListener("blur", this.blurHandler), this.stopRefreshTimer(), this.clearPtzAutoStopTimer(), super.disconnectedCallback();
	}
	willUpdate(e) {
		if (e.has("camera") && e.get("camera")?.name !== this.camera?.name && (this.ptzInfo = null, this.ptzError = null, this.ptzLoading = !1, this.showPtz = !1), this.hass && this.camera) {
			if (this.playbackEvent) (e.has("hass") || e.has("camera") || e.has("playbackEvent")) && (this.stopRefreshTimer(), this.playerController.start({
				cameraName: this.camera.name,
				enabled: this.camera.enabled,
				cameraFps: this.camera.camera_fps,
				recordEnabled: this.camera.record_enabled,
				fallbackSnapshotUrl: this.camera.snapshot_url ?? null,
				go2rtcStreams: this.go2rtcStreams,
				focused: this.focused,
				bbox: this.activeBbox,
				zones: this.showZones,
				hasPlaybackEvent: !0
			}));
			else if (this.playbackMode === "vod") {
				this.stopRefreshTimer();
				let t = e.has("playbackMode") && e.get("playbackMode") !== "vod", n = e.has("camera");
				t || n || e.has("hass") ? this.playerController.startVod({
					cameraName: this.camera.name,
					timestamp: this.vodTimestamp,
					paused: this.vodPaused,
					playbackRate: this.vodPlaybackRate,
					hasRecording: this.hasRecordingAtTimestamp,
					recordEnabled: this.camera.record_enabled,
					seekSeq: this.vodSeekSeq
				}) : (e.has("vodSeekSeq") || e.has("hasRecordingAtTimestamp") ? this.playerController.seekVod(this.vodTimestamp, this.hasRecordingAtTimestamp, this.camera.record_enabled) : e.has("vodTimestamp") && !this.isSyncLeader && this.playerController.syncVodClock(this.vodTimestamp, this.vodPlaybackRate), e.has("vodPaused") && this.playerController.setVodPaused(this.vodPaused), e.has("vodPlaybackRate") && this.playerController.setVodPlaybackRate(this.vodPlaybackRate));
			} else if (e.has("playbackMode") && e.get("playbackMode") === "vod" && this.playbackMode === "live") this.stopRefreshTimer(), this.playerController.exitVodToLive();
			else if (e.has("hass") || e.has("camera") || e.has("focused") || e.has("go2rtcStreams") || e.has("playbackEvent")) {
				this.stopRefreshTimer();
				let t = e.get("camera");
				e.has("camera") && t?.name === this.camera.name && !e.has("hass") && !e.has("focused") && !e.has("go2rtcStreams") && !e.has("playbackEvent") ? this.playerController.updateCameraHealth(this.camera.enabled, this.camera.camera_fps, this.camera.record_enabled) : this.playerController.start({
					cameraName: this.camera.name,
					enabled: this.camera.enabled,
					cameraFps: this.camera.camera_fps,
					recordEnabled: this.camera.record_enabled,
					fallbackSnapshotUrl: this.camera.snapshot_url ?? null,
					go2rtcStreams: this.go2rtcStreams,
					focused: this.focused,
					bbox: this.activeBbox,
					zones: this.showZones,
					hasPlaybackEvent: !1
				});
			}
		} else !this.hass && e.has("hass") && this.startRefreshTimer();
	}
	updated() {
		if (this.hass) {
			let e = this.shadowRoot?.querySelector("video.live-video");
			this.playerController.attachVideoElement(e);
		}
	}
	startRefreshTimer() {
		this.stopRefreshTimer(), document.visibilityState !== "hidden" && (this.refreshTimer = window.setInterval(() => {
			this.camera?.enabled && this.camera.camera_fps > 0 && !this.playbackEvent && (this.snapshotTick += 1);
		}, 3e3));
	}
	stopRefreshTimer() {
		this.refreshTimer !== null && (window.clearInterval(this.refreshTimer), this.refreshTimer = null);
	}
	get isOffline() {
		return !this.camera || !this.camera.enabled || this.camera.camera_fps <= 0;
	}
	buildSnapshotSrc() {
		let e = L(this.camera?.snapshot_url);
		return e ? `${e}${e.includes("?") ? "&" : "?"}bbox=${this.activeBbox ? "1" : "0"}&zones=${this.showZones ? "1" : "0"}&t=${this.snapshotTick}` : null;
	}
	clearPtzAutoStopTimer() {
		this.ptzAutoStopTimer !== null && (clearTimeout(this.ptzAutoStopTimer), this.ptzAutoStopTimer = null);
	}
	async loadPtzInfo(e = !1) {
		if (!this.hass || !this.camera) return;
		let t = this.camera.name, n = this.ptzInfoCache.get(t);
		if (!e && n && Date.now() - n.fetchedAt < fx) this.ptzInfo = n.info, this.ptzError = null;
		else {
			this.ptzLoading = !0, this.ptzError = null;
			try {
				let e = await new mt(this.hass).getPtzInfo(t);
				if (this.camera?.name !== t) return;
				this.ptzInfoCache.set(t, {
					info: e,
					fetchedAt: Date.now()
				}), this.ptzInfo = e;
			} catch (e) {
				if (this.camera?.name !== t) return;
				this.ptzError = e instanceof Error ? e.message : "Keine ONVIF-PTZ-Funktionen oder Kamera nicht erreichbar";
			} finally {
				this.camera?.name === t && (this.ptzLoading = !1);
			}
		}
	}
	handlePtzHoldStart(e, t, n) {
		(e.pointerType !== "mouse" || e.button === 0) && (this.clearPtzAutoStopTimer(), this.ptzPointerActive = !0, e.currentTarget?.setPointerCapture?.(e.pointerId), this.emitPtz(t, n));
	}
	handlePtzHoldEnd() {
		this.ptzPointerActive && (this.ptzPointerActive = !1, this.suppressNextPtzClick = !0, queueMicrotask(() => {
			this.suppressNextPtzClick = !1;
		}), this.emitPtz("stop"));
	}
	handlePtzClick(e, t) {
		this.suppressNextPtzClick ? this.suppressNextPtzClick = !1 : (this.emitPtz(e, t), this.clearPtzAutoStopTimer(), this.ptzAutoStopTimer = setTimeout(() => {
			this.ptzAutoStopTimer = null, this.emitPtz("stop");
		}, 350));
	}
	emitPtz(e, t, n) {
		this.camera && this.dispatchEvent(new CustomEvent("fs-ptz-command", {
			detail: {
				camera: this.camera.name,
				action: e,
				direction: t,
				preset: n
			},
			bubbles: !0,
			composed: !0
		}));
	}
	emitAction(e, t = {}) {
		this.camera && this.dispatchEvent(new CustomEvent(e, {
			detail: {
				camera: this.camera.name,
				...t
			},
			bubbles: !0,
			composed: !0
		}));
	}
	renderOfflineOverlay() {
		return this.camera ? P`
      <div class="offline-overlay" role="status">
        <div class="offline-title">
          ⚠ ${this.camera.name} nicht erreichbar
        </div>
        <div class="offline-sub">
          RTSP/Pipeline-Status: ${this.camera.enabled ? "0.0 FPS (Timeout)" : "Deaktiviert"}.
          Kein aktueller Live-Stream verfügbar.
        </div>
        <div class="offline-actions">
          ${this.hass ? P`
                <button
                  type="button"
                  class="fs-btn fs-btn--compact fs-btn--primary"
                  @click=${() => {
			this.forceSnapshotWhenOffline = !1, this.playerController.reconnect(!0);
		}}
                >
                  Neu verbinden
                </button>
              ` : F}
          <button
            type="button"
            class="fs-btn fs-btn--compact"
            @click=${() => {
			this.forceSnapshotWhenOffline = !0, this.hass && this.playerController.forceOfflineSnapshot();
		}}
          >
            Letzter Snapshot
          </button>
          <button
            type="button"
            class="fs-btn fs-btn--compact"
            @click=${() => this.emitAction("fs-open-diagnostics")}
          >
            Diagnose
          </button>
        </div>
      </div>
    ` : F;
	}
	renderMediaArea() {
		if (!this.camera) return F;
		if (this.playbackEvent) {
			let e = L(this.playbackEvent.clip_url), t = L(this.playbackEvent.snapshot_url) ?? L(this.playbackEvent.thumbnail_url);
			if (e) return P`
          <video
            class="media"
            controls
            autoplay
            playsinline
            poster=${t ?? ""}
            src=${e}
            aria-label=${`Clip Wiedergabe ${this.camera.name}`}
          ></video>
        `;
			if (t) return P`
          <img
            class="media"
            src=${t}
            alt=${`Ereignis-Snapshot ${this.camera.name}`}
          />
        `;
		}
		if (this.playbackMode === "vod") {
			let e = this.playerController.state, t = this.buildSnapshotSrc() ?? "", n = !this.camera.record_enabled || !this.hasRecordingAtTimestamp || e.vodStatus === "gap";
			return P`
        <video
          class="media live-video"
          autoplay
          playsinline
          .muted=${e.muted}
          poster=${t}
          aria-label=${`VOD Wiedergabe ${this.camera.name}`}
        ></video>
        ${n ? P`
              <div class="vod-gap-overlay" role="status">
                <div class="offline-title">
                  ${this.camera.record_enabled ? `Keine Aufnahme um ${h8(this.vodTimestamp)}` : "Aufnahmen deaktiviert"}
                </div>
                <div class="offline-sub">
                  ${this.camera.record_enabled ? `${this.camera.name} hat für diesen Zeitpunkt kein Segment.` : `${this.camera.name} zeichnet derzeit nicht auf.`}
                </div>
                <button
                  type="button"
                  class="fs-btn fs-btn--compact fs-btn--primary"
                  @click=${() => this.emitAction("fs-return-live")}
                >
                  ● Zur Live
                </button>
              </div>
            ` : F}
      `;
		}
		if (this.hass) {
			let e = this.playerController.state;
			if ((e.phase === "offline" || this.isOffline && e.phase === "idle") && !this.forceSnapshotWhenOffline) return this.renderOfflineOverlay();
			if (e.phase === "degraded_snapshot" || e.activeTransport === "snapshot") {
				let t = L(e.snapshotSrc) ?? this.buildSnapshotSrc();
				return t ? P`
          <img
            class="media"
            src=${t}
            alt=${`Live Ansicht ${this.camera.name}`}
          />
        ` : P`
            <div class="offline-overlay">
              <div class="offline-title">${this.camera.name}</div>
              <div class="offline-sub">Signierte Snapshot-URL nicht verfügbar.</div>
            </div>
          `;
			}
			let t = this.buildSnapshotSrc() ?? "";
			return P`
        <video
          class="media live-video"
          autoplay
          playsinline
          .muted=${e.muted}
          poster=${t}
          aria-label=${`Live Stream ${this.camera.name}`}
        ></video>
      `;
		}
		if (this.isOffline && !this.forceSnapshotWhenOffline) return this.renderOfflineOverlay();
		let e = this.buildSnapshotSrc();
		return e ? P`
      <img
        class="media"
        src=${e}
        alt=${`Live Ansicht ${this.camera.name}`}
      />
    ` : P`
        <div class="offline-overlay">
          <div class="offline-title">${this.camera.name}</div>
          <div class="offline-sub">Signierte Snapshot-URL nicht verfügbar.</div>
        </div>
      `;
	}
	renderPtzOverlay() {
		if (!this.camera || !this.showPtz) return F;
		let e = this.camera, t = this.ptzInfo?.camera === e.name ? this.ptzInfo : e.ptz, n = t.pan_tilt || t.zoom || t.presets.length > 0;
		return P`
      <div
        class="ptz-overlay"
        role="region"
        aria-label=${`PTZ Steuerung ${e.name}`}
        @keydown=${(e) => {
			e.key === "Escape" && (e.preventDefault(), this.showPtz = !1, (this.shadowRoot?.querySelector("button[data-action=\"ptz-toggle\"]"))?.focus());
		}}
      >
        <div class="ptz-header">
          <span>PTZ · ${e.name}</span>
          <div class="ptz-header-actions">
            ${this.hass ? P`
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    aria-label="PTZ-Capabilities aktualisieren"
                    title="PTZ-Capabilities aktualisieren"
                    @click=${() => void this.loadPtzInfo(!0)}
                  >
                    ↻
                  </button>
                ` : F}
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              aria-label="PTZ schließen"
              title="PTZ schließen"
              @click=${() => {
			this.showPtz = !1;
		}}
            >
              ✕
            </button>
          </div>
        </div>

        ${this.ptzLoading ? P`<div class="ptz-status" role="status">Lade ONVIF-PTZ…</div>` : this.ptzError || !n ? P`
                <div class="ptz-status" role="status">
                  Keine ONVIF-PTZ-Funktionen oder Kamera nicht erreichbar
                </div>
              ` : P`
                ${t.pan_tilt ? P`
                      <div class="ptz-grid">
                        <span></span>
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact"
                          aria-label="PTZ hoch"
                          title="PTZ hoch"
                          @pointerdown=${(e) => this.handlePtzHoldStart(e, "move", "up")}
                          @pointerup=${() => this.handlePtzHoldEnd()}
                          @pointercancel=${() => this.handlePtzHoldEnd()}
                          @lostpointercapture=${() => this.handlePtzHoldEnd()}
                          @click=${() => this.handlePtzClick("move", "up")}
                        >
                          ▲
                        </button>
                        <span></span>
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact"
                          aria-label="PTZ links"
                          title="PTZ links"
                          @pointerdown=${(e) => this.handlePtzHoldStart(e, "move", "left")}
                          @pointerup=${() => this.handlePtzHoldEnd()}
                          @pointercancel=${() => this.handlePtzHoldEnd()}
                          @lostpointercapture=${() => this.handlePtzHoldEnd()}
                          @click=${() => this.handlePtzClick("move", "left")}
                        >
                          ◀
                        </button>
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact fs-btn--danger"
                          aria-label="PTZ stopp"
                          title="PTZ stopp"
                          @click=${() => {
			this.clearPtzAutoStopTimer(), this.emitPtz("stop");
		}}
                        >
                          ■
                        </button>
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact"
                          aria-label="PTZ rechts"
                          title="PTZ rechts"
                          @pointerdown=${(e) => this.handlePtzHoldStart(e, "move", "right")}
                          @pointerup=${() => this.handlePtzHoldEnd()}
                          @pointercancel=${() => this.handlePtzHoldEnd()}
                          @lostpointercapture=${() => this.handlePtzHoldEnd()}
                          @click=${() => this.handlePtzClick("move", "right")}
                        >
                          ▶
                        </button>
                        <span></span>
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact"
                          aria-label="PTZ runter"
                          title="PTZ runter"
                          @pointerdown=${(e) => this.handlePtzHoldStart(e, "move", "down")}
                          @pointerup=${() => this.handlePtzHoldEnd()}
                          @pointercancel=${() => this.handlePtzHoldEnd()}
                          @lostpointercapture=${() => this.handlePtzHoldEnd()}
                          @click=${() => this.handlePtzClick("move", "down")}
                        >
                          ▼
                        </button>
                        <span></span>
                      </div>
                    ` : F}
                ${t.zoom ? P`
                      <div class="ptz-zoom-row">
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact"
                          aria-label="Zoom raus"
                          @pointerdown=${(e) => this.handlePtzHoldStart(e, "zoom", "out")}
                          @pointerup=${() => this.handlePtzHoldEnd()}
                          @pointercancel=${() => this.handlePtzHoldEnd()}
                          @lostpointercapture=${() => this.handlePtzHoldEnd()}
                          @click=${() => this.handlePtzClick("zoom", "out")}
                        >
                          Zoom −
                        </button>
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact"
                          aria-label="Zoom rein"
                          @pointerdown=${(e) => this.handlePtzHoldStart(e, "zoom", "in")}
                          @pointerup=${() => this.handlePtzHoldEnd()}
                          @pointercancel=${() => this.handlePtzHoldEnd()}
                          @lostpointercapture=${() => this.handlePtzHoldEnd()}
                          @click=${() => this.handlePtzClick("zoom", "in")}
                        >
                          Zoom +
                        </button>
                      </div>
                    ` : F}
                ${t.presets.length > 0 ? P`
                      <div class="ptz-presets">
                        ${t.presets.map((e) => P`
                            <button
                              type="button"
                              class="fs-btn fs-btn--compact"
                              @click=${() => this.emitPtz("preset", void 0, e)}
                            >
                              ${e}
                            </button>
                          `)}
                      </div>
                    ` : F}
              `}
      </div>
    `;
	}
	resolveStatusBadge() {
		if (this.playbackEvent) return {
			cls: "fs-pill--detection",
			text: `CLIP ${h8(this.playbackEvent.start_time)}`
		};
		if (this.playbackMode === "vod") {
			let e = this.playerController.state;
			return !this.camera?.record_enabled || !this.hasRecordingAtTimestamp || e.vodStatus === "gap" ? {
				cls: "fs-pill--detection",
				text: `VOD LÜCKE · ${h8(this.vodTimestamp)}`
			} : this.vodPaused ? {
				cls: "fs-pill--vod",
				text: `VOD PAUSE · ${h8(this.vodTimestamp)}`
			} : {
				cls: "fs-pill--vod",
				text: `VOD · ${h8(this.vodTimestamp)}`
			};
		}
		if (!this.hass) return this.isOffline ? {
			cls: "fs-pill--offline",
			text: "OFFLINE"
		} : {
			cls: "fs-pill--live",
			text: "LIVE"
		};
		let e = this.playerController.state;
		return (e.phase === "offline" || this.isOffline) && !this.forceSnapshotWhenOffline ? {
			cls: "fs-pill--offline",
			text: "OFFLINE"
		} : e.phase === "degraded_snapshot" ? {
			cls: "fs-pill--detection",
			text: "SNAPSHOT"
		} : e.phase === "reconnecting" ? {
			cls: "fs-pill--detection",
			text: "RECONNECT"
		} : e.phase === "paused_hidden" ? {
			cls: "fs-pill--detection",
			text: "PAUSIERT"
		} : e.phase === "connecting" ? {
			cls: "fs-pill--detection",
			text: `VERBINDE · ${(e.activeTransport ?? "webrtc").toUpperCase()}`
		} : e.phase === "playing" ? {
			cls: "fs-pill--live",
			text: `LIVE · ${(e.activeTransport ?? "webrtc").toUpperCase()}${e.metrics.firstFrameMs === null ? "" : ` · ${e.metrics.firstFrameMs}ms`}`
		} : {
			cls: "fs-pill--live",
			text: "LIVE"
		};
	}
	toggleMute() {
		let e = this.playerController.state, t = !(this.hass ? e.muted : this.localMuted);
		return this.localMuted = t, this.playerController.setMuted(t), t;
	}
	renderAiHudBadges() {
		let e = !!this.liveState?.motionActive, t = Object.entries(this.liveState?.activeObjects ?? {}).filter(([, e]) => e > 0), n = this.aiBadges ?? [], r = this.showZones ? [] : this.highlightedZones ?? [];
		return !e && t.length === 0 && n.length === 0 && r.length === 0 ? F : P`
      <div class="hud-ai-badges" aria-live="polite">
        ${e ? P`<span class="fs-pill fs-pill--alert" role="status">● Bewegung</span>` : F}
        ${t.map(([e, t]) => P`<span class="fs-pill fs-pill--alert">${t}× ${e}</span>`)}
        ${n.map((e) => {
			let t = e.score === void 0 ? "" : ex(e.score), n = t ? ` · ${t}` : "";
			return e.type === "face" ? P`<span class="fs-pill fs-pill--audio">👤 ${e.label}${n}</span>` : e.type === "lpr" ? P`<span class="fs-pill fs-pill--vod">🚗 ${e.label}</span>` : e.type === "zone" ? P`<span class="fs-pill fs-pill--detection">📍 ${e.label}</span>` : P`<span class="fs-pill fs-pill--detection">${e.label}${n}</span>`;
		})}
        ${r.map((e) => P`<span class="fs-pill fs-pill--detection">📍 ${e}</span>`)}
      </div>
    `;
	}
	render() {
		if (!this.camera) return F;
		let e = this.camera, t = this.ptzInfo?.camera === e.name ? this.ptzInfo : e.ptz, n = t.pan_tilt || t.zoom || t.presets.length > 0, r = this.resolveStatusBadge(), i = this.playerController.state, a = this.hass ? i.muted : this.localMuted, o = !!this.hass && i.phase === "playing" && !i.metrics.hasAudioTrack, s = i.metrics.twoWayAudioSupported, c = this.playerController.twoWayAudio.getDisabledReason(), l = !!this.hass && s && c === null, u = i.pttState === "transmitting" || i.pttState === "acquiring", d = e.zone_definitions ?? [], f = d.length > 0 || e.zones.length > 0;
		return P`
      <article class="tile ${this.focused ? "tile--focused" : ""}">
        <div class="viewport">
          ${this.renderMediaArea()}

          <div class="hud-top">
            <div class="hud-meta">
              <span class="fs-pill ${r.cls}" role="status">
                <span class="fs-dot"></span>
                ${r.text}
              </span>
              <span class="fs-pill">${e.name}</span>
              ${i.pttState === "transmitting" ? P`<span class="fs-pill fs-pill--audio" role="status">🎙 TX AKTIV</span>` : F}
            </div>
            <div class="hud-meta">
              <span class="fs-pill">${e.camera_fps.toFixed(1)} fps</span>
              ${e.audio_enabled ? P`<span class="fs-pill">Audio AN</span>` : F}
            </div>
          </div>

          <fs-zone-overlay
            .camera=${e.name}
            .zones=${d}
            .activeZone=${this.selectedZone}
            .highlightedZones=${this.highlightedZones}
            .visible=${this.showZones && d.length > 0}
          ></fs-zone-overlay>

          ${this.showZones && e.zones.length > 0 && d.length === 0 ? P`
                <div class="zones-badges">
                  ${e.zones.map((e) => P`<span class="fs-pill">Zone: ${e}</span>`)}
                </div>
              ` : F}
          ${this.renderAiHudBadges()}
          ${this.renderPtzOverlay()}
        </div>

        ${i.pttError ? P`
              <div class="ptt-error-bar" role="alert" aria-live="assertive">
                ${i.pttError}
              </div>
            ` : F}

        <fs-quick-toggles
          .camera=${e}
          .isAdmin=${!!this.hass?.user?.is_admin}
          .features=${dx}
          .onToggle=${this.hass ? this.handleQuickToggle : void 0}
        ></fs-quick-toggles>

        <div
          class="dock"
          role="toolbar"
          aria-label=${`Kamerasteuerung ${e.name}`}
          @keydown=${p8}
          @focusin=${m8}
        >
          ${this.playbackEvent || this.playbackMode === "vod" ? P`
                <button
                  type="button"
                  class="fs-btn fs-btn--compact fs-btn--primary"
                  tabindex="0"
                  aria-keyshortcuts="l"
                  @click=${() => this.emitAction("fs-return-live")}
                >
                  ● <span class="btn-label">Zur Live</span>
                </button>
              ` : P`
                <button
                  type="button"
                  class="fs-btn fs-btn--compact"
                  tabindex="0"
                  aria-pressed=${this.focused ? "true" : "false"}
                  @click=${() => this.emitAction("fs-focus-camera")}
                >
                  ⛶ <span class="btn-label">${this.focused ? "Grid" : "Fokus"}</span>
                </button>
              `}

          <button
            type="button"
            class="fs-btn fs-btn--compact"
            tabindex="-1"
            aria-pressed=${!a && !o ? "true" : "false"}
            aria-disabled=${o ? "true" : "false"}
            aria-label=${o ? "Kein Audio im aktuellen Stream" : a ? "Ton einschalten" : "Ton stummschalten"}
            title=${o ? `Kein Audio im ${(i.activeTransport ?? "aktuellen").toUpperCase()}-Stream` : a ? "Ton einschalten" : "Ton stummschalten"}
            @click=${() => {
			if (o) return;
			let e = !a;
			this.localMuted = e, this.playerController.setMuted(e);
		}}
          >
            ${a || o ? "🔇" : "🔊"} <span class="btn-label">Ton</span>
          </button>

          <button
            type="button"
            class="fs-btn fs-btn--compact ${u ? "fs-btn--ptt-active" : ""}"
            tabindex="-1"
            aria-pressed=${u ? "true" : "false"}
            aria-disabled=${l ? "false" : "true"}
            aria-label=${u ? "TX — Sprechfunk aktiv" : "PTT — Sprechfunk (Push-to-Talk)"}
            title=${l ? "Halten zum Sprechen (Leertaste/Enter zum Umschalten)" : c ?? "2-Wege-Audio von Kamera nicht unterstützt"}
            @pointerdown=${(e) => {
			l && (e.pointerType !== "mouse" || e.button === 0) && (e.currentTarget?.setPointerCapture?.(e.pointerId), this.playerController.startPtt());
		}}
            @pointerup=${() => {
			this.playerController.state.pttState !== "idle" && this.playerController.stopPtt();
		}}
            @pointercancel=${() => {
			this.playerController.state.pttState !== "idle" && this.playerController.stopPtt();
		}}
            @lostpointercapture=${() => {
			this.playerController.state.pttState !== "idle" && this.playerController.stopPtt();
		}}
            @keydown=${(e) => {
			l && (e.key === "Enter" || e.key === " " ? (e.preventDefault(), this.playerController.togglePtt()) : e.key === "Escape" && (e.preventDefault(), this.playerController.stopPtt()));
		}}
          >
            🎙 <span class="btn-label">${u ? "TX" : "PTT"}</span>
          </button>

          <button
            type="button"
            class="fs-btn fs-btn--compact"
            tabindex="-1"
            aria-label="Snapshot aktualisieren"
            title="Snapshot aktualisieren"
            @click=${() => {
			this.snapshotTick += 1, this.forceSnapshotWhenOffline = !0, this.hass && this.playerController.forceOfflineSnapshot();
		}}
          >
            📷 <span class="btn-label">Snapshot</span>
          </button>

          ${n ? P`
                <button
                  type="button"
                  data-action="ptz-toggle"
                  class="fs-btn fs-btn--compact"
                  tabindex="-1"
                  aria-pressed=${this.showPtz ? "true" : "false"}
                  @click=${() => {
			let e = !this.showPtz;
			this.showPtz = e, e && this.loadPtzInfo(!1);
		}}
                >
                  ⌖ <span class="btn-label">PTZ</span>
                </button>
              ` : F}

          <button
            type="button"
            class="fs-btn fs-btn--compact"
            tabindex="-1"
            aria-pressed=${this.showZones && f ? "true" : "false"}
            aria-disabled=${f ? "false" : "true"}
            title=${f ? "Zonen-Overlay umschalten" : "Keine Zonen"}
            @click=${() => {
			f && (this.showZones = !this.showZones);
		}}
          >
            ◫ <span class="btn-label">${f ? "Zonen" : "Keine Zonen"}</span>
          </button>

          <button
            type="button"
            class="fs-btn fs-btn--compact dock-spacer"
            tabindex="-1"
            @click=${() => this.emitAction("fs-open-recordings")}
          >
            🎞 <span class="btn-label">Aufnahmen</span>
          </button>
        </div>
      </article>
    `;
	}
};
customElements.get("fs-camera-tile") || customElements.define("fs-camera-tile", px);
// src/components/fs-birdseye-view.ts
var mx = [
	{
		mode: "continuous",
		label: "Continuous"
	},
	{
		mode: "motion",
		label: "Motion"
	},
	{
		mode: "objects",
		label: "Objects"
	}
];
function hx(e) {
	let t = typeof e == "string" ? e.trim().toLowerCase() : "";
	return t === "motion" || t === "objects" ? t : "continuous";
}
var gx = class extends I {
	static {
		this.properties = {
			hass: { type: Object },
			birdseyeStatus: { type: Object },
			birdseyeConfig: { type: Object },
			cameras: { type: Array },
			events: { type: Array },
			go2rtcStreams: { type: Array },
			isAdmin: { type: Boolean },
			restreamFailed: {
				type: Boolean,
				state: !0
			}
		};
	}
	constructor() {
		super(), this.restreamDataSource = {
			getStreamUrls: async () => {
				let e = this.birdseyeStatus, t = L(e?.webrtc_ws_url) ?? "", n = L(e?.mse_ws_url) ?? "", r = L(e?.webrtc_http_url) ?? "";
				if (!t && !n) throw Error("Birdseye Restream-URLs nicht verfügbar");
				return {
					stream: "birdseye",
					webrtc_http_url: r,
					webrtc_ws_url: t,
					mse_ws_url: n
				};
			},
			sendWebRtcOffer: (e, t) => this.hass ? new mt(this.hass).sendWebRtcOffer(e, t) : Promise.reject(/* @__PURE__ */ Error("HomeAssistant connection unavailable")),
			getVodUrl: (e, t, n) => Promise.reject(/* @__PURE__ */ Error("Birdseye unterstützt kein VOD-HLS"))
		}, this.hass = void 0, this.birdseyeStatus = null, this.birdseyeConfig = null, this.cameras = [], this.events = [], this.go2rtcStreams = [], this.isAdmin = !1, this.restreamFailed = !1, this.playerController = new d8(this, {
			dataSource: this.restreamDataSource,
			allowedTransports: ["webrtc", "mse"]
		});
	}
	static {
		this.styles = [f8, o`
      :host {
        display: block;
      }

      .birdseye-shell {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .birdseye-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        border-radius: var(--fs-radius-md);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-surface);
      }

      .bar-group {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }

      .restream-frame {
        position: relative;
        aspect-ratio: 16 / 9;
        inline-size: 100%;
        border-radius: var(--fs-radius-md);
        border: 1px solid var(--fs-border-subtle);
        background: #05080f;
        overflow: clip;
      }

      .media {
        display: block;
        inline-size: 100%;
        block-size: 100%;
        object-fit: contain;
        background: #05080f;
      }

      .restream-hud {
        position: absolute;
        inset-block-start: 10px;
        inset-inline: 10px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        pointer-events: none;
        z-index: 2;
      }

      .camera-jump-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .mosaic-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }

      .mosaic-tile--hero {
        grid-column: span 2;
      }

      @media (max-width: 820px) {
        .mosaic-grid {
          grid-template-columns: 1fr;
        }

        .mosaic-tile--hero {
          grid-column: span 1;
        }
      }
    `];
	}
	get effectiveConfig() {
		let e = this.birdseyeStatus?.birdseye, t = this.birdseyeConfig;
		return {
			enabled: e?.enabled ?? t?.enabled ?? !0,
			mode: hx(e?.mode ?? t?.mode ?? "continuous"),
			restream: e?.restream ?? t?.restream ?? !1,
			width: e?.width ?? t?.width ?? 1280,
			height: e?.height ?? t?.height ?? 720
		};
	}
	get useNativeRestream() {
		return !!(this.hass && this.birdseyeStatus?.stream_available === !0 && !this.restreamFailed && this.effectiveConfig.enabled);
	}
	willUpdate(e) {
		if (e.has("birdseyeStatus") && this.birdseyeStatus?.stream_available && (this.restreamFailed = !1), this.useNativeRestream) {
			if (this.playerController.state.phase === "offline") {
				this.restreamFailed = !0;
				return;
			}
			(e.has("hass") || e.has("birdseyeStatus") || e.has("birdseyeConfig")) && this.playerController.start({
				cameraName: "birdseye",
				enabled: !0,
				cameraFps: 15,
				recordEnabled: !1,
				go2rtcStreams: ["birdseye"],
				focused: !0
			});
		}
	}
	updated() {
		if (this.useNativeRestream) {
			let e = this.shadowRoot?.querySelector("video.live-video");
			this.playerController.attachVideoElement(e);
		}
	}
	getActiveCamerasForMode(e) {
		let t = Math.floor(Date.now() / 1e3), n = e === "motion" ? 30 : 60, r = /* @__PURE__ */ new Set();
		for (let e of this.events) (t - (e.end_time ?? e.start_time) <= n || t - e.start_time <= n) && r.add(e.camera);
		return {
			heroNames: r,
			noActiveObjects: e === "objects" && r.size === 0
		};
	}
	emitMode(e) {
		this.isAdmin && this.dispatchEvent(new CustomEvent("fs-birdseye-mode", {
			detail: { mode: e },
			bubbles: !0,
			composed: !0
		}));
	}
	emitToggle(e) {
		this.isAdmin && this.dispatchEvent(new CustomEvent("fs-birdseye-toggle", {
			detail: { enabled: e },
			bubbles: !0,
			composed: !0
		}));
	}
	render() {
		let e = this.effectiveConfig, t = hx(e.mode), n = this.useNativeRestream, r = this.playerController.state, i = this.birdseyeStatus?.restream_hint ?? "Birdseye-Restream deaktiviert — Client-Aktivitäts-Mosaik aktiv", a = this.cameras.filter((e) => e.enabled), o = a.length > 0 ? a : this.cameras, s = this.getActiveCamerasForMode(t);
		return P`
      <section class="birdseye-shell" aria-label="Birdseye Übersicht">
        <div class="birdseye-bar">
          <div class="bar-group">
            <span class="fs-pill fs-pill--live">
              <span class="fs-dot"></span>
              BIRDSEYE · ${t.toUpperCase()}
            </span>
            ${n ? F : P`<span class="fs-pill fs-pill--detection">${i}</span>`}
          </div>

          <div
            class="bar-group"
            role="toolbar"
            aria-label="Birdseye Steuerung"
            @keydown=${p8}
            @focusin=${m8}
          >
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              tabindex="0"
              aria-pressed=${e.enabled ? "true" : "false"}
              aria-disabled=${this.isAdmin ? "false" : "true"}
              title=${this.isAdmin ? "Birdseye ein-/ausschalten" : "Admin erforderlich"}
              @click=${() => this.emitToggle(!e.enabled)}
            >
              ${e.enabled ? "Birdseye AN" : "Birdseye AUS"}
            </button>

            ${mx.map((e) => P`
                <button
                  type="button"
                  class="fs-btn fs-btn--compact"
                  tabindex="-1"
                  aria-pressed=${t === e.mode ? "true" : "false"}
                  aria-disabled=${this.isAdmin ? "false" : "true"}
                  title=${this.isAdmin ? `Modus ${e.label}` : "Admin erforderlich"}
                  @click=${() => this.emitMode(e.mode)}
                >
                  ${e.label}
                </button>
              `)}

            <button
              type="button"
              class="fs-btn fs-btn--compact"
              tabindex="-1"
              aria-label="Birdseye Status aktualisieren"
              @click=${() => this.dispatchEvent(new CustomEvent("fs-birdseye-refresh", {
			bubbles: !0,
			composed: !0
		}))}
            >
              ↻
            </button>
          </div>
        </div>

        ${n ? P`
              <div class="restream-frame">
                <video
                  class="media live-video"
                  autoplay
                  playsinline
                  muted
                  aria-label="Birdseye Restream"
                ></video>
                <div class="restream-hud">
                  <span class="fs-pill fs-pill--live">
                    <span class="fs-dot"></span>
                    BIRDSEYE · ${(r.activeTransport ?? "webrtc").toUpperCase()}
                  </span>
                  <span class="fs-pill">
                    ${e.width}×${e.height} · ${t}
                  </span>
                </div>
              </div>

              ${o.length > 0 ? P`
                    <div class="camera-jump-bar" aria-label="Kamera Fokus-Schnellwahl">
                      ${o.map((e) => P`
                          <button
                            type="button"
                            class="fs-btn fs-btn--compact"
                            @click=${() => this.dispatchEvent(new CustomEvent("fs-focus-camera", {
			detail: { camera: e.name },
			bubbles: !0,
			composed: !0
		}))}
                          >
                            ⛶ ${e.name}
                          </button>
                        `)}
                    </div>
                  ` : F}
            ` : P`
              ${s.noActiveObjects ? P`
                    <div class="fs-banner fs-banner--warning" role="status">
                      <span>Keine aktiven Objekte — zeige Kamera-Übersicht</span>
                    </div>
                  ` : F}
              <div class="mosaic-grid">
                ${o.map((e) => P`
                    <div class=${t !== "continuous" && s.heroNames.has(e.name) ? "mosaic-tile--hero" : ""}>
                      <fs-camera-tile
                        .hass=${this.hass}
                        .camera=${e}
                        .go2rtcStreams=${this.go2rtcStreams}
                        .focused=${!1}
                      ></fs-camera-tile>
                    </div>
                  `)}
              </div>
            `}
      </section>
    `;
	}
};
customElements.get("fs-birdseye-view") || customElements.define("fs-birdseye-view", gx);
// src/components/fs-timeline-bar.ts
var _x = [
	{
		minutes: 15,
		label: "15m"
	},
	{
		minutes: 60,
		label: "1h"
	},
	{
		minutes: 360,
		label: "6h"
	},
	{
		minutes: 1440,
		label: "24h"
	}
], e5 = [
	.5,
	1,
	2,
	4
], t5 = 1, n5 = 3600, r5 = 10, i5 = class extends I {
	static {
		this.properties = {
			segments: { type: Array },
			segmentsByCamera: { type: Object },
			cameras: { type: Array },
			events: { type: Array },
			currentTimestamp: { type: Number },
			windowStart: { type: Number },
			windowEnd: { type: Number },
			isLive: { type: Boolean },
			paused: { type: Boolean },
			playbackRate: { type: Number },
			coupled: { type: Boolean },
			zoomMinutes: { type: Number },
			cameraName: { type: String },
			exportsBlocked: { type: Boolean },
			diskPolicyMessage: { type: String },
			exportSelectionActive: { type: Boolean },
			exportStartTs: { type: Number },
			exportEndTs: { type: Number },
			exportLimitHint: {
				type: String,
				state: !0
			}
		};
	}
	constructor() {
		super(), this.dragging = !1, this.dragMode = "playhead", this.previewTimestamp = null, this.hoverX = null, this.viewportWidth = 600, this.viewportHeight = 68, this.dpr = 1, this.staticCanvas = null, this.staticDirty = !0, this.rafId = null, this.seekDebounceTimer = null, this.resizeObserver = null, this.segments = [], this.segmentsByCamera = {}, this.cameras = [], this.events = [], this.currentTimestamp = Math.floor(Date.now() / 1e3), this.windowStart = null, this.windowEnd = null, this.isLive = !0, this.paused = !1, this.playbackRate = 1, this.coupled = !0, this.zoomMinutes = 60, this.cameraName = "", this.exportsBlocked = !1, this.diskPolicyMessage = "", this.exportSelectionActive = !1, this.exportStartTs = null, this.exportEndTs = null, this.exportLimitHint = null;
	}
	static {
		this.styles = [f8, o`
      :host {
        display: block;
      }

      .timeline-shell {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px;
        border-radius: var(--fs-radius-md);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-surface);
      }

      .transport-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .transport-group {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }

      .time-readout {
        font-variant-numeric: tabular-nums;
        font-size: 0.9rem;
        font-weight: 700;
        padding: 6px 12px;
        border-radius: var(--fs-radius-sm);
        background: var(--fs-bg-elevated);
        border: 1px solid var(--fs-border-subtle);
        color: var(--fs-text-primary);
      }

      .rate-select {
        min-block-size: var(--fs-touch-min);
        padding-inline: 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-glass-border);
        background: var(--fs-glass-hud);
        color: var(--fs-text-primary);
        font-size: 0.8rem;
        font-weight: 700;
        cursor: pointer;
      }

      .rate-select:focus-visible {
        outline: var(--fs-focus-ring);
        outline-offset: 2px;
      }

      .canvas-wrap {
        position: relative;
        inline-size: 100%;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: #070b12;
        overflow: clip;
        touch-action: none;
        cursor: ew-resize;
      }

      .canvas-wrap:focus-visible {
        outline: var(--fs-focus-ring);
        outline-offset: 2px;
      }

      canvas {
        display: block;
        inline-size: 100%;
        block-size: 100%;
      }

      .legend {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 14px;
        font-size: 0.78rem;
        color: var(--fs-text-secondary);
      }

      .legend-item {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .swatch {
        inline-size: 10px;
        block-size: 10px;
        border-radius: 3px;
      }

      .export-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 8px 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid rgba(34, 211, 238, 0.35);
        background: rgba(34, 211, 238, 0.08);
        font-size: 0.82rem;
      }

      .export-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
        font-variant-numeric: tabular-nums;
      }

      .export-hint {
        color: var(--fs-warning, #fbbf24);
        font-size: 0.78rem;
      }

      .export-blocked-note {
        color: var(--fs-danger, #f87171);
        font-size: 0.78rem;
      }
    `];
	}
	get effectiveLanes() {
		if (this.cameras.length > 0) return this.cameras;
		let e = Object.keys(this.segmentsByCamera);
		return e.length > 0 ? e : [this.cameraName || "Kamera"];
	}
	get computedCanvasHeight() {
		let e = Math.max(1, this.effectiveLanes.length);
		return e <= 1 ? 68 : Math.max(68, 24 + e * 24);
	}
	get windowBounds() {
		if (this.windowStart !== null && this.windowEnd !== null && this.windowEnd > this.windowStart) return {
			start: this.windowStart,
			end: this.windowEnd
		};
		let e = Math.max(this.currentTimestamp, Math.floor(Date.now() / 1e3));
		return {
			start: e - (lb[this.zoomMinutes] ?? 3600),
			end: e
		};
	}
	get displayTimestamp() {
		return this.previewTimestamp ?? this.currentTimestamp;
	}
	firstUpdated() {
		let e = this.renderRoot.querySelector(".canvas-wrap");
		if (!e) return;
		let t = (e) => {
			let t = Math.max(300, Math.round(e || 600)), n = this.computedCanvasHeight, r = typeof window < "u" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
			(t !== this.viewportWidth || n !== this.viewportHeight || r !== this.dpr) && (this.viewportWidth = t, this.viewportHeight = n, this.dpr = r, this.staticDirty = !0, this.scheduleDraw());
		}, n = e.getBoundingClientRect?.();
		n && n.width > 0 && t(n.width), typeof ResizeObserver < "u" && (this.resizeObserver = new ResizeObserver((e) => {
			let n = e[0];
			n && t(n.contentRect.width);
		}), this.resizeObserver.observe(e));
	}
	disconnectedCallback() {
		this.resizeObserver &&= (this.resizeObserver.disconnect(), null), this.rafId !== null && typeof cancelAnimationFrame < "u" && (cancelAnimationFrame(this.rafId), this.rafId = null), this.clearSeekDebounce(), super.disconnectedCallback();
	}
	willUpdate(e) {
		let t = this.computedCanvasHeight;
		t !== this.viewportHeight && (this.viewportHeight = t, this.staticDirty = !0), (e.has("segments") || e.has("segmentsByCamera") || e.has("cameras") || e.has("events") || e.has("windowStart") || e.has("windowEnd") || e.has("zoomMinutes") || e.has("cameraName")) && (this.staticDirty = !0);
	}
	updated() {
		this.scheduleDraw();
	}
	renderFrameNow() {
		this.drawCompositeFrame();
	}
	scheduleDraw() {
		typeof requestAnimationFrame > "u" ? this.drawCompositeFrame() : this.rafId === null && (this.rafId = requestAnimationFrame(() => {
			this.rafId = null, this.drawCompositeFrame();
		}));
	}
	ensureStaticCanvas() {
		if (typeof document > "u") return null;
		this.staticCanvas ||= document.createElement("canvas");
		let e = Math.round(this.viewportWidth * this.dpr), t = Math.round(this.viewportHeight * this.dpr);
		return (this.staticCanvas.width !== e || this.staticCanvas.height !== t) && (this.staticCanvas.width = e, this.staticCanvas.height = t, this.staticDirty = !0), this.staticCanvas;
	}
	redrawStaticLayer() {
		let e = this.ensureStaticCanvas();
		if (!e) return;
		let t = e.getContext?.("2d");
		if (!t) return;
		let n = this.viewportWidth, r = this.viewportHeight;
		t.save(), t.setTransform?.(this.dpr, 0, 0, this.dpr, 0, 0), t.clearRect(0, 0, n, r), t.fillStyle = "#070b12", t.fillRect(0, 0, n, r);
		let { start: i, end: a } = this.windowBounds, o = this.effectiveLanes, s = o.length > 1, c = s ? 20 : 28;
		t.fillStyle = "#94a3b8", t.font = "11px sans-serif";
		for (let e of pb(i, a, this.zoomMinutes)) {
			let r = db(e, i, a, n);
			t.fillRect(r, 0, 1, 8), r < n - 48 && t.fillText(h8(e).slice(0, 5), r + 3, 12);
		}
		o.forEach((e, r) => {
			let o = 20 + r * (c + 4), l = this.segmentsByCamera[e] ?? (r === 0 ? this.segments : []);
			t.fillStyle = "rgba(30, 41, 59, 0.45)", t.fillRect(0, o, n, c), t.fillStyle = "rgba(59, 130, 246, 0.55)";
			for (let e of l) {
				if (e.end_time < i || e.start_time > a) continue;
				let r = db(Math.max(i, e.start_time), i, a, n), s = db(Math.min(a, e.end_time), i, a, n);
				t.fillRect(r, o + 2, Math.max(2, s - r), c - 4);
			}
			for (let r of this.events) {
				if (this.cameras.length > 0 && r.camera !== e) continue;
				let s = r.end_time ?? r.start_time + 12;
				if (s < i || r.start_time > a) continue;
				let l = db(Math.max(i, r.start_time), i, a, n), u = db(Math.min(a, s), i, a, n), d = Math.max(4, u - l);
				t.fillStyle = r.label === "person" ? "#ef4444" : "#f59e0b", t.fillRect(l, o, d, c), r.sub_label && (t.fillStyle = r.label === "car" ? "#22d3ee" : "#c084fc", t.fillRect(l, o, d, 3));
			}
			s && (t.fillStyle = "rgba(5, 8, 15, 0.78)", t.fillRect(4, o + 2, Math.min(116, e.length * 7 + 12), 14), t.fillStyle = "#e2e8f0", t.font = "10px sans-serif", t.fillText(e, 8, o + 12));
		}), t.restore(), this.staticDirty = !1;
	}
	drawCompositeFrame() {
		let e = this.renderRoot.querySelector("canvas");
		if (!e) return;
		let t = e.getContext?.("2d");
		if (!t) return;
		let n = this.viewportWidth, r = this.viewportHeight, i = Math.round(n * this.dpr), a = Math.round(r * this.dpr);
		e.width !== i && (e.width = i), e.height !== a && (e.height = a), this.staticDirty && this.redrawStaticLayer(), t.save(), t.setTransform?.(this.dpr, 0, 0, this.dpr, 0, 0), t.clearRect(0, 0, n, r), this.staticCanvas ? t.drawImage?.(this.staticCanvas, 0, 0, n, r) : (t.fillStyle = "#070b12", t.fillRect(0, 0, n, r));
		let { start: o, end: s } = this.windowBounds;
		if (this.hoverX !== null && this.hoverX >= 0 && this.hoverX <= n) {
			let e = fb(this.hoverX, o, s, n);
			t.fillStyle = "rgba(226, 232, 240, 0.45)", t.fillRect(this.hoverX, 0, 1, r);
			let i = h8(e), a = Math.min(n - 62, Math.max(4, this.hoverX + 6));
			t.fillStyle = "rgba(5, 8, 15, 0.9)", t.fillRect(a - 2, 2, 58, 15), t.fillStyle = "#ffffff", t.font = "10px sans-serif", t.fillText(i, a + 2, 13);
		}
		if (this.exportSelectionActive && this.exportStartTs !== null && this.exportEndTs !== null && this.exportEndTs > this.exportStartTs) {
			let e = db(ub(this.exportStartTs, o, s), o, s, n), i = db(ub(this.exportEndTs, o, s), o, s, n), a = Math.min(e, i), c = Math.max(2, Math.abs(i - e));
			t.fillStyle = "rgba(34, 211, 238, 0.22)", t.fillRect(a, 0, c, r), t.fillStyle = "#22d3ee", t.fillRect(a - 1.5, 0, 3, r), t.fillRect(a + c - 1.5, 0, 3, r), t.fillRect(a - 5, Math.max(0, r / 2 - 9), 10, 18), t.fillRect(a + c - 5, Math.max(0, r / 2 - 9), 10, 18);
			let l = Math.round(this.exportEndTs - this.exportStartTs), u = this.formatDuration(l), d = Math.max(46, u.length * 7 + 12), f = Math.min(n - d - 4, Math.max(4, a + c / 2 - d / 2));
			t.fillStyle = "rgba(5, 8, 15, 0.9)", t.fillRect(f, r - 18, d, 15), t.fillStyle = "#22d3ee", t.font = "10px sans-serif", t.fillText(u, f + 6, r - 7);
		}
		let c = db(ub(this.displayTimestamp, o, s), o, s, n);
		t.fillStyle = this.isLive ? "#34d399" : "#22d3ee", t.fillRect(c - 1, 0, 3, r), t.beginPath?.(), t.moveTo?.(c - 5, 0), t.lineTo?.(c + 6, 0), t.lineTo?.(c + .5, 7), t.closePath?.(), t.fill?.(), t.restore();
	}
	clearSeekDebounce() {
		this.seekDebounceTimer !== null && (clearTimeout(this.seekDebounceTimer), this.seekDebounceTimer = null);
	}
	emitSeek(e, t) {
		let { start: n, end: r } = this.windowBounds, i = ub(e, n, r);
		this.dispatchEvent(new CustomEvent("fs-seek", {
			detail: {
				timestamp: i,
				immediate: t
			},
			bubbles: !0,
			composed: !0
		}));
	}
	emitScrubPreview(e) {
		let { start: t, end: n } = this.windowBounds, r = ub(e, t, n);
		this.previewTimestamp = r, this.scheduleDraw(), this.dispatchEvent(new CustomEvent("fs-scrub-preview", {
			detail: { timestamp: r },
			bubbles: !0,
			composed: !0
		}));
	}
	emitStep(e) {
		this.clearSeekDebounce(), this.previewTimestamp = null, this.emitSeek(this.currentTimestamp + e, !0);
	}
	pointerToTimestamp(e) {
		let t = e.currentTarget.getBoundingClientRect?.(), n = Math.max(1, t?.width || this.viewportWidth), r = t?.left ?? 0, i = e.clientX - r;
		this.hoverX = i;
		let { start: a, end: o } = this.windowBounds;
		return fb(i, a, o, n);
	}
	formatDuration(e) {
		let t = Math.max(0, Math.round(e)), n = Math.floor(t / 3600), r = Math.floor(t % 3600 / 60), i = t % 60;
		return n > 0 ? `${String(n).padStart(2, "0")}:${String(r).padStart(2, "0")}:${String(i).padStart(2, "0")}` : `${String(r).padStart(2, "0")}:${String(i).padStart(2, "0")}`;
	}
	clampExportRange(e, t, n) {
		let r = this.windowBounds, i = Math.max(r.end, Math.floor(Date.now() / 1e3)), a = Math.max(0, Math.min(e, i)), o = Math.max(0, Math.min(t, i)), s = !1;
		return o - a < t5 && (n === "start" ? a = Math.max(0, o - t5) : o = Math.min(i, a + t5)), o - a > n5 && (s = !0, n === "start" ? a = o - n5 : o = a + n5), {
			start: a,
			end: o,
			limited: s
		};
	}
	toggleExportSelection() {
		if (this.exportSelectionActive) {
			this.clearExportSelection();
			return;
		}
		let e = this.windowBounds, t = ub(this.displayTimestamp, e.start, e.end), n = Math.max(e.start, t - 30), r = Math.min(e.end, Math.max(n + 1, t + 30)), i = this.clampExportRange(n, r, "end");
		this.exportSelectionActive = !0, this.exportStartTs = i.start, this.exportEndTs = i.end, this.exportLimitHint = i.limited ? `Max. Exportdauer: ${n5} s` : null, this.scheduleDraw();
	}
	clearExportSelection() {
		this.exportSelectionActive = !1, this.exportStartTs = null, this.exportEndTs = null, this.exportLimitHint = null, this.dragMode = "playhead", this.scheduleDraw();
	}
	setExportInPoint(e) {
		let t = this.windowBounds, n = ub(e ?? this.displayTimestamp, t.start, t.end), r = this.exportEndTs !== null && this.exportEndTs > n ? this.exportEndTs : Math.min(t.end, n + 60), i = this.clampExportRange(n, r, "end");
		this.exportSelectionActive = !0, this.exportStartTs = i.start, this.exportEndTs = i.end, this.exportLimitHint = i.limited ? `Max. Exportdauer auf ${n5} s begrenzt` : null, this.scheduleDraw();
	}
	setExportOutPoint(e) {
		let t = this.windowBounds, n = ub(e ?? this.displayTimestamp, t.start, t.end), r = this.exportStartTs !== null && this.exportStartTs < n ? this.exportStartTs : Math.max(t.start, n - 60), i = this.clampExportRange(r, n, "start");
		this.exportSelectionActive = !0, this.exportStartTs = i.start, this.exportEndTs = i.end, this.exportLimitHint = i.limited ? `Max. Exportdauer auf ${n5} s begrenzt` : null, this.scheduleDraw();
	}
	requestExport() {
		if (this.exportsBlocked || !this.exportSelectionActive || this.exportStartTs === null || this.exportEndTs === null || this.exportEndTs <= this.exportStartTs) return;
		let e = this.cameraName || this.cameras[0] || "";
		if (!e) return;
		let t = this.clampExportRange(this.exportStartTs, this.exportEndTs, "end");
		this.dispatchEvent(new CustomEvent("fs-export-range-request", {
			detail: {
				camera: e,
				startTs: t.start,
				endTs: t.end
			},
			bubbles: !0,
			composed: !0
		}));
	}
	handlePointerDown(e) {
		this.dragging = !0, e.currentTarget.setPointerCapture?.(e.pointerId);
		let t = e.currentTarget.getBoundingClientRect?.(), n = Math.max(1, t?.width || this.viewportWidth), r = e.clientX - (t?.left ?? 0), { start: i, end: a } = this.windowBounds;
		if (this.exportSelectionActive && this.exportStartTs !== null && this.exportEndTs !== null) {
			let e = db(ub(this.exportStartTs, i, a), i, a, n), t = db(ub(this.exportEndTs, i, a), i, a, n);
			if (Math.abs(r - e) <= r5) {
				this.dragMode = "export-start";
				return;
			}
			if (Math.abs(r - t) <= r5) {
				this.dragMode = "export-end";
				return;
			}
		}
		this.dragMode = "playhead";
		let o = this.pointerToTimestamp(e);
		this.emitScrubPreview(o), this.clearSeekDebounce(), this.seekDebounceTimer = setTimeout(() => {
			this.seekDebounceTimer = null, this.previewTimestamp !== null && this.emitSeek(this.previewTimestamp, !1);
		}, 180);
	}
	handlePointerMove(e) {
		let t = this.pointerToTimestamp(e);
		if (!this.dragging) this.scheduleDraw();
		else if (this.dragMode === "export-start" && this.exportEndTs !== null) {
			let e = this.clampExportRange(t, this.exportEndTs, "start");
			this.exportStartTs = e.start, this.exportEndTs = e.end, this.exportLimitHint = e.limited ? `Max. Exportdauer auf ${n5} s begrenzt` : null, this.scheduleDraw();
		} else if (this.dragMode === "export-end" && this.exportStartTs !== null) {
			let e = this.clampExportRange(this.exportStartTs, t, "end");
			this.exportStartTs = e.start, this.exportEndTs = e.end, this.exportLimitHint = e.limited ? `Max. Exportdauer auf ${n5} s begrenzt` : null, this.scheduleDraw();
		} else this.emitScrubPreview(t), this.seekDebounceTimer === null && (this.seekDebounceTimer = setTimeout(() => {
			this.seekDebounceTimer = null, this.previewTimestamp !== null && this.emitSeek(this.previewTimestamp, !1);
		}, 180));
	}
	handlePointerUp(e) {
		if (!this.dragging) return;
		if (this.dragging = !1, e.currentTarget.releasePointerCapture?.(e.pointerId), this.dragMode !== "playhead") {
			this.dragMode = "playhead", this.scheduleDraw();
			return;
		}
		this.clearSeekDebounce();
		let t = this.previewTimestamp === null ? this.pointerToTimestamp(e) : this.previewTimestamp;
		this.previewTimestamp = null, this.emitSeek(t, !0);
	}
	handleCanvasKeydown(e) {
		let t = e.shiftKey ? 30 : 10;
		e.key === "ArrowLeft" ? (e.preventDefault(), e.stopPropagation(), this.emitStep(-t)) : e.key === "ArrowRight" ? (e.preventDefault(), e.stopPropagation(), this.emitStep(t)) : e.key === "Home" ? (e.preventDefault(), e.stopPropagation(), this.emitSeek(this.windowBounds.start, !0)) : e.key === "End" ? (e.preventDefault(), e.stopPropagation(), this.emitSeek(this.windowBounds.end, !0)) : e.key === "i" || e.key === "I" ? (e.preventDefault(), e.stopPropagation(), this.setExportInPoint()) : (e.key === "o" || e.key === "O") && (e.preventDefault(), e.stopPropagation(), this.setExportOutPoint());
	}
	render() {
		let e = this.windowBounds, t = this.displayTimestamp, n = this.effectiveLanes.length;
		return P`
      <section class="timeline-shell" aria-label="24/7 Zeitleiste">
        <div class="transport-row">
          <div
            class="transport-group"
            role="toolbar"
            aria-label="Timeline Transport"
            @keydown=${p8}
            @focusin=${m8}
          >
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              tabindex="0"
              aria-pressed=${this.paused ? "true" : "false"}
              aria-keyshortcuts="Space"
              aria-label=${this.paused ? "Play — Wiedergabe fortsetzen" : "Pause — Wiedergabe pausieren"}
              @click=${() => this.dispatchEvent(new CustomEvent("fs-toggle-pause", {
			detail: { paused: !this.paused },
			bubbles: !0,
			composed: !0
		}))}
            >
              ${this.paused ? "▶ Play" : "⏸ Pause"}
            </button>
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              tabindex="-1"
              @click=${() => this.emitStep(-30)}
            >
              ◀ -30s
            </button>
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              tabindex="-1"
              @click=${() => this.emitStep(-10)}
            >
              -10s
            </button>
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              tabindex="-1"
              @click=${() => this.emitStep(10)}
            >
              +10s
            </button>
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              tabindex="-1"
              @click=${() => this.emitStep(30)}
            >
              +30s ▶
            </button>

            <label class="sr-only" for="fs-rate-select">Wiedergabegeschwindigkeit</label>
            <select
              id="fs-rate-select"
              class="rate-select"
              aria-label="Wiedergabegeschwindigkeit"
              .value=${String(this.playbackRate)}
              @change=${(e) => {
			let t = Number(e.target.value);
			this.dispatchEvent(new CustomEvent("fs-rate-change", {
				detail: { playbackRate: t },
				bubbles: !0,
				composed: !0
			}));
		}}
            >
              ${e5.map((e) => P`<option value=${String(e)} ?selected=${this.playbackRate === e}>
                    ${e}×
                  </option>`)}
            </select>

            <button
              type="button"
              class="fs-btn fs-btn--compact"
              tabindex="-1"
              aria-pressed=${this.coupled ? "true" : "false"}
              title="Multi-Kamera-Timeline synchron koppeln"
              @click=${() => this.dispatchEvent(new CustomEvent("fs-coupling-change", {
			detail: { coupled: !this.coupled },
			bubbles: !0,
			composed: !0
		}))}
            >
              ${this.coupled ? "🔗 Gekoppelt" : "Einzelkamera"}
            </button>

            <span class="time-readout" aria-live="polite">
              ${n > 1 ? `${n} Kameras · ` : this.cameraName ? `${this.cameraName} · ` : ""}${h8(t)}
            </span>
          </div>

          <div
            class="transport-group"
            role="toolbar"
            aria-label="Timeline Zoom"
            @keydown=${p8}
            @focusin=${m8}
          >
            ${_x.map((e, t) => P`
                <button
                  type="button"
                  class="fs-btn fs-btn--compact"
                  tabindex=${t === 0 ? "0" : "-1"}
                  aria-pressed=${this.zoomMinutes === e.minutes ? "true" : "false"}
                  @click=${() => this.dispatchEvent(new CustomEvent("fs-zoom-change", {
			detail: { zoomMinutes: e.minutes },
			bubbles: !0,
			composed: !0
		}))}
                >
                  ${e.label}
                </button>
              `)}
            <button
              type="button"
              class="fs-btn fs-btn--compact ${this.exportSelectionActive ? "fs-btn--primary" : ""}"
              tabindex="-1"
              aria-pressed=${this.exportSelectionActive ? "true" : "false"}
              aria-keyshortcuts="i o"
              @click=${() => this.toggleExportSelection()}
            >
              Export-Bereich
            </button>
            <button
              type="button"
              class="fs-btn fs-btn--compact ${this.isLive ? "" : "fs-btn--primary"}"
              tabindex="-1"
              aria-pressed=${this.isLive ? "true" : "false"}
              aria-keyshortcuts="l"
              @click=${() => this.dispatchEvent(new CustomEvent("fs-return-live", {
			bubbles: !0,
			composed: !0
		}))}
            >
              ● Zur Live
            </button>
          </div>
        </div>

        <div
          class="canvas-wrap"
          style=${`block-size: ${this.computedCanvasHeight}px`}
          tabindex="0"
          role="slider"
          aria-label="Aufnahme-Zeitleiste"
          aria-keyshortcuts="ArrowLeft ArrowRight"
          aria-valuemin=${e.start}
          aria-valuemax=${e.end}
          aria-valuenow=${Math.round(t)}
          @keydown=${this.handleCanvasKeydown}
          @pointerdown=${this.handlePointerDown}
          @pointermove=${this.handlePointerMove}
          @pointerup=${this.handlePointerUp}
          @pointerleave=${() => {
			this.hoverX = null, this.scheduleDraw();
		}}
          @pointercancel=${() => {
			this.dragging = !1, this.previewTimestamp = null, this.clearSeekDebounce(), this.scheduleDraw();
		}}
        >
          <canvas></canvas>
        </div>

        ${this.exportSelectionActive && this.exportStartTs !== null && this.exportEndTs !== null ? P`
              <div class="export-bar" role="region" aria-label="Export-Auswahl">
                <div class="export-meta">
                  <strong>Export-Auswahl:</strong>
                  <span>Start: ${h8(this.exportStartTs)}</span>
                  <span>Ende: ${h8(this.exportEndTs)}</span>
                  <span>
                    Dauer: ${this.formatDuration(this.exportEndTs - this.exportStartTs)}
                    (max. 60:00)
                  </span>
                  ${this.exportLimitHint ? P`<span class="export-hint">${this.exportLimitHint}</span>` : F}
                  ${this.exportsBlocked ? P`<span class="export-blocked-note"
                        >${this.diskPolicyMessage || "Export blockiert: Weniger als 5 % freier Speicher."}</span
                      >` : F}
                </div>
                <div class="transport-group">
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    @click=${() => this.setExportInPoint()}
                  >
                    In [I]
                  </button>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    @click=${() => this.setExportOutPoint()}
                  >
                    Out [O]
                  </button>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact fs-btn--primary"
                    ?disabled=${this.exportsBlocked || !(this.cameraName || this.cameras[0])}
                    @click=${() => this.requestExport()}
                  >
                    Clip exportieren
                  </button>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    @click=${() => this.clearExportSelection()}
                  >
                    Abbrechen
                  </button>
                </div>
              </div>
            ` : F}

        <div class="legend">
          <span class="legend-item">
            <span class="swatch" style="background: var(--fs-motion)"></span>
            24/7 Aufnahme
          </span>
          <span class="legend-item">
            <span class="swatch" style="background: var(--fs-alert)"></span>
            Person / Alert
          </span>
          <span class="legend-item">
            <span class="swatch" style="background: var(--fs-detection)"></span>
            Detektion (Auto / Tier)
          </span>
          <span class="legend-item">
            <span
              class="swatch"
              style=${`background: ${this.isLive ? "var(--fs-accent-live)" : "var(--fs-export)"}`}
            ></span>
            ${this.isLive ? "Live-Playhead" : "VOD-Playhead"}
          </span>
        </div>
      </section>
    `;
	}
};
customElements.get("fs-timeline-bar") || customElements.define("fs-timeline-bar", i5);
// src/components/fs-export-vault.ts
var a5 = 5e3;
function o5(e, t) {
	let n = (e || t || "frigate-export").replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 80) || "frigate-export";
	return n.toLowerCase().endsWith(".mp4") ? n : `${n}.mp4`;
}
var s5 = class extends I {
	static {
		this.properties = {
			client: { type: Object },
			isAdmin: { type: Boolean },
			diskPolicy: { type: Object },
			retentionDays: { type: Number },
			refreshKey: { type: Number },
			exports: {
				type: Array,
				state: !0
			},
			loading: {
				type: Boolean,
				state: !0
			},
			error: {
				type: String,
				state: !0
			},
			selectedIds: {
				type: Array,
				state: !0
			},
			confirmDeleteIds: {
				type: Array,
				state: !0
			},
			deleting: {
				type: Boolean,
				state: !0
			},
			statusMessage: {
				type: String,
				state: !0
			}
		};
	}
	constructor() {
		super(), this.pollTimer = null, this.client = null, this.isAdmin = !1, this.diskPolicy = null, this.retentionDays = 30, this.refreshKey = 0, this.exports = [], this.loading = !1, this.error = null, this.selectedIds = [], this.confirmDeleteIds = [], this.deleting = !1, this.statusMessage = null;
	}
	static {
		this.styles = [f8, o`
      :host {
        display: block;
      }

      .vault-shell {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .vault-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .vault-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }

      .policy-banner {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-surface);
        font-size: 0.85rem;
      }

      .policy-banner--blocked {
        border-color: rgba(248, 113, 113, 0.55);
        background: rgba(248, 113, 113, 0.12);
        color: #fecaca;
      }

      .confirm-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid rgba(251, 191, 36, 0.55);
        background: rgba(251, 191, 36, 0.12);
        font-size: 0.85rem;
      }

      .export-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .export-card {
        display: grid;
        grid-template-columns: auto 1fr auto;
        align-items: center;
        gap: 12px;
        padding: 12px;
        border-radius: var(--fs-radius-md);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-surface);
      }

      .export-card--no-select {
        grid-template-columns: 1fr auto;
      }

      .export-info {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-inline-size: 0;
      }

      .export-title-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }

      .export-title {
        font-weight: 600;
        color: var(--fs-text-primary);
      }

      .export-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        font-size: 0.8rem;
        color: var(--fs-text-secondary);
      }

      .status-pill {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 0.74rem;
        font-weight: 600;
      }

      .status-pill--ready {
        background: rgba(52, 211, 153, 0.16);
        color: #6ee7b7;
      }

      .status-pill--pending {
        background: rgba(34, 211, 238, 0.16);
        color: #67e8f9;
      }

      .card-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }

      .empty-state {
        padding: 24px;
        text-align: center;
        border-radius: var(--fs-radius-md);
        border: 1px dashed var(--fs-border-subtle);
        color: var(--fs-text-secondary);
      }

      @media (max-width: 720px) {
        .export-card,
        .export-card--no-select {
          grid-template-columns: 1fr;
        }
      }
    `];
	}
	connectedCallback() {
		super.connectedCallback();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.stopPolling();
	}
	updated(e) {
		(e.has("client") || e.has("refreshKey")) && this.loadExports();
	}
	stopPolling() {
		this.pollTimer !== null && (clearInterval(this.pollTimer), this.pollTimer = null);
	}
	syncPolling() {
		this.exports.some((e) => e.in_progress) && this.client ? this.pollTimer === null && (this.pollTimer = setInterval(() => {
			this.loadExports(!0);
		}, a5)) : this.stopPolling();
	}
	async loadExports(e = !1) {
		if (this.client) {
			e || (this.loading = !0), this.error = null;
			try {
				let e = await this.client.listExports();
				this.exports = Array.isArray(e) ? e : [];
				let t = new Set(this.exports.map((e) => e.id));
				this.selectedIds = this.selectedIds.filter((e) => t.has(e)), this.syncPolling();
			} catch (e) {
				this.error = e instanceof Error ? e.message : "Exporte konnten nicht geladen werden.", this.stopPolling();
			} finally {
				this.loading = !1;
			}
		}
	}
	toggleSelect(e) {
		this.isAdmin && (this.selectedIds = this.selectedIds.includes(e) ? this.selectedIds.filter((t) => t !== e) : [...this.selectedIds, e]);
	}
	requestDelete(e) {
		this.isAdmin && e.length !== 0 && (this.confirmDeleteIds = [...e]);
	}
	async confirmDelete() {
		if (this.isAdmin && this.client && this.confirmDeleteIds.length !== 0) {
			this.deleting = !0, this.error = null, this.statusMessage = null;
			try {
				let e = await this.client.deleteExports(this.confirmDeleteIds), t = e.count || e.deleted_ids.length || this.confirmDeleteIds.length;
				this.confirmDeleteIds = [], this.selectedIds = [], this.statusMessage = `${t} Export(e) gelöscht.`, await this.loadExports();
			} catch (e) {
				this.error = e instanceof Error ? e.message : "Löschen fehlgeschlagen.";
			} finally {
				this.deleting = !1;
			}
		}
	}
	formatRemainingRetention(e) {
		if (!Number.isFinite(e) || e <= 0) return "Aufbewahrung unbekannt";
		let t = e + Math.max(1, this.diskPolicy?.export_retention_days ?? this.retentionDays ?? 30) * 86400 - Math.floor(Date.now() / 1e3);
		return t <= 0 ? "Bereinigung fällig" : `Restlaufzeit: ${Math.ceil(t / 86400)} Tag(e)`;
	}
	render() {
		let e = this.diskPolicy, t = e?.min_free_disk_percent ?? 5, n = e?.export_retention_days ?? this.retentionDays ?? 30, r = e?.min_free_percent_observed, i = !!e?.exports_blocked;
		return P`
      <section class="vault-shell" aria-label="Export-Tresor">
        <div class="vault-header">
          <div>
            <strong>Export-Tresor</strong>
            <span class="export-meta">
              MP4-Proxy-Download &amp; automatische Bereinigung nach ${n} Tagen
            </span>
          </div>
          <div class="vault-actions">
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              ?disabled=${this.loading}
              @click=${() => void this.loadExports()}
            >
              ${this.loading ? "Lade…" : "Aktualisieren"}
            </button>
            ${this.isAdmin && this.selectedIds.length > 0 ? P`
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact fs-btn--danger"
                    ?disabled=${this.deleting}
                    @click=${() => this.requestDelete(this.selectedIds)}
                  >
                    Ausgewählte löschen (${this.selectedIds.length})
                  </button>
                ` : F}
          </div>
        </div>

        <div
          class="policy-banner ${i ? "policy-banner--blocked" : ""}"
          role="status"
        >
          <span>
            <strong>Disk-Schutz-Policy:</strong>
            Blockade bei &lt; ${t.toFixed(1)} % freiem Speicher
            ${r == null ? " (Speicher-Metrik nicht verfügbar — Fail-Closed)" : ` (aktuell min. ${r.toFixed(1)} % frei${e?.critical_mount ? ` auf ${e.critical_mount}` : ""})`}
          </span>
          <span>
            ${i ? "Exporte blockiert" : `Auto-Cleanup: > ${n} Tage`}
          </span>
        </div>

        ${this.error ? P`<div class="policy-banner policy-banner--blocked" role="alert">
              ${this.error}
            </div>` : F}
        ${this.statusMessage ? P`<div class="policy-banner" role="status">${this.statusMessage}</div>` : F}

        ${this.isAdmin && this.confirmDeleteIds.length > 0 ? P`
              <div class="confirm-bar" role="alertdialog" aria-label="Löschen bestätigen">
                <span>
                  ${this.confirmDeleteIds.length} Export(e) unwiderruflich löschen?
                </span>
                <div class="vault-actions">
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact fs-btn--danger"
                    ?disabled=${this.deleting}
                    @click=${() => void this.confirmDelete()}
                  >
                    ${this.deleting ? "Lösche…" : "Endgültig löschen"}
                  </button>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    ?disabled=${this.deleting}
                    @click=${() => {
			this.confirmDeleteIds = [];
		}}
                  >
                    Abbrechen
                  </button>
                </div>
              </div>
            ` : F}

        ${this.exports.length === 0 ? P`
              <div class="empty-state">
                ${this.loading ? "Lade Exporte…" : "Keine Exporte im Tresor vorhanden."}
              </div>
            ` : P`
              <div class="export-list">
                ${this.exports.map((e) => {
			let t = L(e.download_url), n = o5(e.name, e.id), r = !e.in_progress && !!t;
			return P`
                    <article
                      class="export-card ${this.isAdmin ? "" : "export-card--no-select"}"
                    >
                      ${this.isAdmin ? P`
                            <input
                              type="checkbox"
                              aria-label=${`Export ${e.name || e.id} auswählen`}
                              .checked=${this.selectedIds.includes(e.id)}
                              @change=${() => this.toggleSelect(e.id)}
                            />
                          ` : F}
                      <div class="export-info">
                        <div class="export-title-row">
                          <span class="export-title">${e.name || e.id}</span>
                          <span
                            class="status-pill ${e.in_progress ? "status-pill--pending" : "status-pill--ready"}"
                          >
                            ${e.in_progress ? "Wird erstellt…" : "Fertig"}
                          </span>
                        </div>
                        <div class="export-meta">
                          <span>Kamera: ${e.camera}</span>
                          <span>Erstellt: ${g8(e.date)}</span>
                          <span>${this.formatRemainingRetention(e.date)}</span>
                        </div>
                      </div>
                      <div class="card-actions">
                        ${r ? P`
                              <a
                                class="fs-btn fs-btn--compact fs-btn--primary"
                                href=${t}
                                download=${n}
                              >
                                MP4 herunterladen
                              </a>
                            ` : P`
                              <button
                                type="button"
                                class="fs-btn fs-btn--compact"
                                disabled
                                aria-disabled="true"
                              >
                                ${e.in_progress ? "Wird erstellt…" : "Download nicht verfügbar"}
                              </button>
                            `}
                        ${this.isAdmin ? P`
                              <button
                                type="button"
                                class="fs-btn fs-btn--compact fs-btn--danger"
                                ?disabled=${this.deleting}
                                @click=${() => this.requestDelete([e.id])}
                              >
                                Löschen
                              </button>
                            ` : F}
                      </div>
                    </article>
                  `;
		})}
              </div>
            `}
      </section>
    `;
	}
};
customElements.get("fs-export-vault") || customElements.define("fs-export-vault", s5);
// src/components/fs-event-explorer.ts
var c5 = [
	"bark",
	"speech",
	"yell",
	"fire_alarm"
], l5 = new Set(c5), u5 = [
	{
		label: "Alle",
		value: null
	},
	{
		label: ">= -40 dB",
		value: -40
	},
	{
		label: ">= -25 dB",
		value: -25
	},
	{
		label: ">= -15 dB",
		value: -15
	}
];
function d5(e, t = 240) {
	if (!e) return {
		text: "",
		fullText: "",
		truncated: !1
	};
	let n = "";
	for (let t = 0; t < e.length; t += 1) {
		let r = e.charCodeAt(t);
		r >= 32 && r !== 127 ? n += e[t] : (r === 9 || r === 10 || r === 13) && (n += " ");
	}
	let r = n.replace(/\s+/g, " ").trim();
	return r.length <= t ? {
		text: r,
		fullText: r,
		truncated: !1
	} : {
		text: `${r.slice(0, t).trimEnd()}…`,
		fullText: r,
		truncated: !0
	};
}
function f5() {
	return {
		tab: "all",
		camera: "all",
		label: "all",
		zone: "all",
		subLabel: "all",
		onlyUnreviewed: !1,
		onlyWithClip: !1,
		searchText: "",
		searchMode: "local",
		semanticSearchType: "thumbnail",
		audioLabels: [],
		minAudioDbfs: null,
		classifications: [],
		faces: [],
		plates: []
	};
}
var p5 = class extends I {
	static {
		this.properties = {
			events: { type: Array },
			reviews: { type: Array },
			cameras: { type: Array },
			labels: { type: Array },
			zones: { type: Array },
			isAdmin: { type: Boolean },
			client: { type: Object },
			semanticSearchEnabled: { type: Boolean },
			diskPolicy: { type: Object },
			retentionDays: { type: Number },
			exportVaultRefreshKey: { type: Number },
			initialTab: { type: String },
			filter: {
				type: Object,
				state: !0
			},
			activeClipEvent: {
				type: Object,
				state: !0
			},
			semanticResults: {
				type: Array,
				state: !0
			},
			semanticLoading: {
				type: Boolean,
				state: !0
			},
			semanticError: {
				type: String,
				state: !0
			},
			expandedDescriptions: {
				type: Object,
				state: !0
			},
			filtersExpanded: {
				type: Boolean,
				state: !0
			}
		};
	}
	constructor() {
		super(), this.semanticDebounceTimer = null, this.semanticRequestSeq = 0, this.events = [], this.reviews = [], this.cameras = [], this.labels = [], this.zones = [], this.isAdmin = !1, this.client = null, this.semanticSearchEnabled = !1, this.diskPolicy = null, this.retentionDays = 30, this.exportVaultRefreshKey = 0, this.initialTab = null, this.filter = f5(), this.activeClipEvent = null, this.semanticResults = null, this.semanticLoading = !1, this.semanticError = null, this.expandedDescriptions = {}, this.filtersExpanded = !1;
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.semanticDebounceTimer !== null && (clearTimeout(this.semanticDebounceTimer), this.semanticDebounceTimer = null);
	}
	static {
		this.styles = [f8, o`
      :host {
        display: block;
        min-inline-size: 0;
        max-inline-size: 100%;
        overflow-x: hidden;
      }

      .explorer {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-inline-size: 0;
        max-inline-size: 100%;
      }

      .bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-surface);
        min-inline-size: 0;
      }

      .bar--primary {
        gap: 6px;
      }

      .primary-controls {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        flex: 1 1 280px;
        min-inline-size: 0;
      }

      .secondary-filters {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 8px 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-surface);
        min-inline-size: 0;
      }

      .secondary-filters--collapsed {
        display: none;
      }

      .tabs,
      .filters-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        min-inline-size: 0;
      }

      .tabs {
        overflow-x: auto;
        max-inline-size: 100%;
      }

      .search-input,
      .filter-select {
        min-block-size: 36px;
        padding: 6px 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-elevated);
        color: var(--fs-text-primary);
        font-size: 0.84rem;
      }

      .search-input {
        min-inline-size: min(200px, 100%);
        flex: 1 1 180px;
      }

      .search-input:focus-visible,
      .filter-select:focus-visible {
        outline: var(--fs-focus-ring);
        outline-offset: 2px;
      }

      .chip-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }

      .chip-label {
        font-size: 0.78rem;
        font-weight: 700;
        color: var(--fs-text-muted);
        margin-inline-end: 4px;
      }

      .cards-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr));
        gap: 10px;
      }

      .event-card {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 8px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-surface);
        min-inline-size: 0;
      }

      .event-card--alert {
        border-color: rgba(239, 68, 68, 0.55);
      }

      .card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 0.8rem;
        color: var(--fs-text-secondary);
      }

      .thumb-wrap {
        position: relative;
        aspect-ratio: 16 / 9;
        inline-size: 100%;
        border-radius: var(--fs-radius-sm);
        overflow: clip;
        background: #060a11;
      }

      .thumb {
        display: block;
        inline-size: 100%;
        block-size: 100%;
        object-fit: cover;
      }

      .meta-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        font-size: 0.86rem;
      }

      .zones-line {
        font-size: 0.8rem;
        color: var(--fs-text-secondary);
      }

      .genai-box {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 8px 10px;
        border-radius: var(--fs-radius-sm);
        background: var(--fs-bg-elevated);
        border: 1px solid var(--fs-border-subtle);
        font-size: 0.82rem;
        color: var(--fs-text-secondary);
        line-height: 1.4;
      }

      .genai-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .fs-pill--genai {
        background: #1e1b4b;
        color: #e0e7ff;
        border: 1px solid #6366f1;
        font-weight: 700;
      }

      .fs-pill--audio {
        background: #0f2942;
        color: #bae6fd;
        border: 1px solid #0284c7;
      }

      .fs-pill--similarity {
        background: #064e3b;
        color: #d1fae5;
        border: 1px solid #10b981;
      }

      .hint-text {
        font-size: 0.78rem;
        color: var(--fs-text-muted);
      }

      .status-banner {
        padding: 10px 12px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-elevated);
        font-size: 0.85rem;
        color: var(--fs-text-secondary);
      }

      .status-banner--error {
        border-color: rgba(239, 68, 68, 0.65);
        color: #fecaca;
      }

      .facets-grid {
        display: flex;
        flex-direction: column;
        gap: 8px;
        inline-size: 100%;
      }

      .card-actions {
        margin-block-start: auto;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .empty-state {
        padding: 32px;
        text-align: center;
        border-radius: var(--fs-radius-md);
        border: 1px dashed var(--fs-border-subtle);
        color: var(--fs-text-secondary);
      }

      dialog.clip-dialog {
        max-inline-size: min(920px, 94dvw);
        inline-size: 100%;
        padding: 0;
        border-radius: var(--fs-radius-lg);
        border: 1px solid var(--fs-glass-border);
        background: var(--fs-bg-surface);
        color: var(--fs-text-primary);
      }

      dialog.clip-dialog::backdrop {
        background: rgba(2, 6, 23, 0.82);
        -webkit-backdrop-filter: blur(6px);
        backdrop-filter: blur(6px);
      }

      .dialog-inner {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 16px;
      }

      .dialog-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .dialog-video {
        display: block;
        inline-size: 100%;
        aspect-ratio: 16 / 9;
        border-radius: var(--fs-radius-sm);
        background: #000;
      }
    `];
	}
	get availableSubLabels() {
		let e = /* @__PURE__ */ new Set();
		for (let t of this.events) t.sub_label && e.add(t.sub_label);
		return Array.from(e).sort();
	}
	get unreviewedReviews() {
		return this.reviews.filter((e) => !e.has_been_reviewed);
	}
	isEventAlert(e) {
		return e.label === "person" || this.reviews.some((t) => t.severity === "alert" && t.camera === e.camera && Math.abs(t.start_time - e.start_time) <= 15);
	}
	isEventUnreviewed(e) {
		return this.reviews.some((t) => !t.has_been_reviewed && t.camera === e.camera && Math.abs(t.start_time - e.start_time) <= 20);
	}
	get availableAudioLabels() {
		let e = new Set(c5);
		for (let t of this.events) t.event_type === "audio" && t.label && e.add(t.label);
		return Array.from(e);
	}
	get availableClassifications() {
		let e = new Set(this.availableFaces), t = new Set(this.availablePlates), n = /* @__PURE__ */ new Set();
		for (let r of this.events) for (let i of r.attributes ?? []) i && !e.has(i) && !t.has(i) && n.add(i);
		return Array.from(n);
	}
	get availableFaces() {
		let e = /* @__PURE__ */ new Set();
		for (let t of this.events) (t.label === "person" || t.label === "face") && t.sub_label && e.add(t.sub_label);
		return Array.from(e);
	}
	get availablePlates() {
		let e = /* @__PURE__ */ new Set();
		for (let t of this.events) (t.label === "car" || t.label === "license_plate") && t.sub_label && e.add(t.sub_label);
		return Array.from(e);
	}
	get filteredEvents() {
		let e = this.filter.searchMode === "semantic" && this.semanticResults !== null ? this.semanticResults : this.events, t = this.filter.searchMode === "local" ? this.filter.searchText.trim().toLowerCase() : "", n = this.filter.audioLabels.map((e) => e.toLowerCase()), r = this.filter.classifications.map((e) => e.toLowerCase()), i = this.filter.faces.map((e) => e.toLowerCase()), a = this.filter.plates.map((e) => e.toLowerCase());
		return e.filter((e) => {
			let o = this.isEventAlert(e);
			if (this.filter.tab === "alerts" && !o || this.filter.tab === "detections" && o || this.filter.camera !== "all" && e.camera !== this.filter.camera || this.filter.label !== "all" && e.label !== this.filter.label || this.filter.zone !== "all" && !e.zones.includes(this.filter.zone) || this.filter.subLabel !== "all" && e.sub_label !== this.filter.subLabel || this.filter.onlyWithClip && !e.has_clip || this.filter.onlyUnreviewed && !this.isEventUnreviewed(e) || n.length > 0 && (!(e.event_type === "audio" || l5.has(e.label.toLowerCase())) || !n.includes(e.label.toLowerCase())) || this.filter.minAudioDbfs !== null && (typeof e.audio_dbfs != "number" || !Number.isFinite(e.audio_dbfs) || e.audio_dbfs < this.filter.minAudioDbfs)) return !1;
			let s = [
				e.label,
				e.sub_label ?? "",
				...e.attributes ?? []
			].filter(Boolean).map((e) => e.toLowerCase());
			if (r.length > 0 && !r.some((e) => s.includes(e))) return !1;
			let c = [e.sub_label ?? "", ...e.attributes ?? []].filter(Boolean).map((e) => e.toLowerCase());
			return !(i.length > 0 && !i.some((e) => c.includes(e)) || a.length > 0 && !a.some((e) => c.includes(e)) || t && ![
				e.camera,
				e.label,
				e.sub_label ?? "",
				e.description ?? "",
				...e.attributes ?? [],
				...e.zones
			].join(" ").toLowerCase().includes(t));
		});
	}
	updateFilter(e) {
		this.filter = {
			...this.filter,
			...e
		};
	}
	toggleFacetValue(e, t) {
		let n = this.filter[e], r = n.includes(t) ? n.filter((e) => e !== t) : [...n, t];
		this.updateFilter({ [e]: r });
	}
	resetAllFilters() {
		this.semanticDebounceTimer !== null && (clearTimeout(this.semanticDebounceTimer), this.semanticDebounceTimer = null), this.semanticRequestSeq += 1, this.filter = f5(), this.semanticResults = null, this.semanticLoading = !1, this.semanticError = null;
	}
	setSearchMode(e) {
		(e !== "semantic" || this.semanticSearchEnabled) && (e === "local" ? (this.semanticDebounceTimer !== null && (clearTimeout(this.semanticDebounceTimer), this.semanticDebounceTimer = null), this.semanticRequestSeq += 1, this.semanticResults = null, this.semanticLoading = !1, this.semanticError = null, this.updateFilter({ searchMode: "local" })) : (this.updateFilter({ searchMode: "semantic" }), this.filter.searchText.trim() && this.executeSemanticSearch()));
	}
	scheduleSemanticSearch() {
		this.semanticDebounceTimer !== null && clearTimeout(this.semanticDebounceTimer), this.semanticDebounceTimer = setTimeout(() => {
			this.semanticDebounceTimer = null, this.executeSemanticSearch();
		}, 300);
	}
	async executeSemanticSearch() {
		if (this.filter.searchMode !== "semantic" || !this.semanticSearchEnabled) return;
		let e = this.filter.searchText.trim();
		if (!e) {
			this.semanticResults = null, this.semanticError = null, this.semanticLoading = !1;
			return;
		}
		if (!this.client) {
			this.emit("fs-semantic-search", {
				query: e,
				searchType: this.filter.semanticSearchType
			});
			return;
		}
		let t = ++this.semanticRequestSeq;
		this.semanticLoading = !0, this.semanticError = null;
		try {
			let n = await this.client.searchSemantic({
				query: e,
				search_type: this.filter.semanticSearchType,
				cameras: this.filter.camera === "all" ? void 0 : [this.filter.camera],
				labels: this.filter.label === "all" ? void 0 : [this.filter.label],
				zones: this.filter.zone === "all" ? void 0 : [this.filter.zone],
				sub_labels: this.filter.subLabel === "all" ? void 0 : [this.filter.subLabel]
			});
			if (t !== this.semanticRequestSeq) return;
			this.semanticResults = n.results;
		} catch (e) {
			if (t !== this.semanticRequestSeq) return;
			this.semanticError = e instanceof Error ? e.message : "Semantische Suche fehlgeschlagen";
		} finally {
			t === this.semanticRequestSeq && (this.semanticLoading = !1);
		}
	}
	async openClipDialog(e) {
		this.activeClipEvent = e, await this.updateComplete;
		let t = this.renderRoot.querySelector("dialog.clip-dialog");
		t && (typeof t.showModal == "function" ? t.open || t.showModal() : t.setAttribute("open", ""));
	}
	closeClipDialog() {
		let e = this.renderRoot.querySelector("dialog.clip-dialog");
		e && (typeof e.close == "function" && e.open ? e.close() : e.removeAttribute("open")), this.activeClipEvent = null;
	}
	openExportsTab() {
		this.updateFilter({ tab: "exports" });
	}
	willUpdate(e) {
		e.has("initialTab") && this.initialTab && (this.filter = {
			...this.filter,
			tab: this.initialTab
		});
	}
	emit(e, t) {
		this.dispatchEvent(new CustomEvent(e, {
			detail: t,
			bubbles: !0,
			composed: !0
		}));
	}
	get activeSecondaryFilterCount() {
		let e = 0;
		return this.filter.searchMode === "semantic" && (e += 1), this.filter.camera !== "all" && (e += 1), this.filter.zone !== "all" && (e += 1), this.filter.label !== "all" && (e += 1), this.filter.subLabel !== "all" && (e += 1), this.filter.onlyUnreviewed && (e += 1), this.filter.onlyWithClip && (e += 1), e += this.filter.audioLabels.length, this.filter.minAudioDbfs !== null && (e += 1), e += this.filter.classifications.length, e += this.filter.faces.length, e += this.filter.plates.length;
	}
	render() {
		let e = this.filteredEvents, t = this.unreviewedReviews.length, n = this.events.filter((e) => this.isEventAlert(e)).length, r = this.events.length - n, i = this.activeSecondaryFilterCount;
		return P`
      <div class="explorer">
        <div class="bar bar--primary">
          <div class="tabs fs-segmented" role="tablist" aria-label="Ereignis-Kategorien">
            <button
              type="button"
              role="tab"
              class="fs-segmented__btn"
              aria-selected=${this.filter.tab === "alerts" ? "true" : "false"}
              @click=${() => this.updateFilter({ tab: "alerts" })}
            >
              Alerts (${n})
            </button>
            <button
              type="button"
              role="tab"
              class="fs-segmented__btn"
              aria-selected=${this.filter.tab === "detections" ? "true" : "false"}
              @click=${() => this.updateFilter({ tab: "detections" })}
            >
              Detections (${r})
            </button>
            <button
              type="button"
              role="tab"
              class="fs-segmented__btn"
              aria-selected=${this.filter.tab === "all" ? "true" : "false"}
              @click=${() => this.updateFilter({ tab: "all" })}
            >
              Alle Events (${this.events.length})
            </button>
            <button
              type="button"
              role="tab"
              class="fs-segmented__btn"
              aria-selected=${this.filter.tab === "exports" ? "true" : "false"}
              @click=${() => this.updateFilter({ tab: "exports" })}
            >
              Export-Tresor
            </button>
          </div>

          ${this.filter.tab === "exports" ? F : P`<div class="primary-controls">
                <input
                  type="search"
                  class="search-input"
                  aria-label="Ereignisse durchsuchen"
                  placeholder=${this.filter.searchMode === "semantic" ? "Semantische Suche (z. B. rotes Auto vor Einfahrt)..." : "Suche nach Person, Kennzeichen, Zone..."}
                  .value=${this.filter.searchText}
                  @input=${(e) => {
			this.updateFilter({ searchText: e.target.value }), this.filter.searchMode === "semantic" && this.scheduleSemanticSearch();
		}}
                  @keydown=${(e) => {
			e.key === "Enter" && this.filter.searchMode === "semantic" && (e.preventDefault(), this.semanticDebounceTimer !== null && (clearTimeout(this.semanticDebounceTimer), this.semanticDebounceTimer = null), this.executeSemanticSearch());
		}}
                />

                ${this.filter.searchMode === "semantic" ? P`
                      <button
                        type="button"
                        class="fs-btn fs-btn--primary fs-btn--subtle"
                        ?disabled=${this.semanticLoading || !this.filter.searchText.trim()}
                        @click=${() => void this.executeSemanticSearch()}
                      >
                        ${this.semanticLoading ? "Suche…" : "Suchen"}
                      </button>
                    ` : F}

                <button
                  type="button"
                  class="fs-btn fs-btn--subtle"
                  aria-expanded=${this.filtersExpanded ? "true" : "false"}
                  aria-pressed=${this.filtersExpanded ? "true" : "false"}
                  @click=${() => {
			this.filtersExpanded = !this.filtersExpanded;
		}}
                >
                  Filter${i > 0 ? ` (${i})` : ""}
                </button>

                ${t > 0 ? P`
                      <button
                        type="button"
                        class="fs-btn fs-btn--primary fs-btn--subtle"
                        @click=${() => this.emit("fs-mark-reviewed", { reviewIds: this.unreviewedReviews.map((e) => e.id) })}
                      >
                        ✓ Alle ${t} als geprüft markieren
                      </button>
                    ` : F}
              </div>`}
        </div>

        ${this.filter.tab === "exports" ? F : P`<div class="secondary-filters ${this.filtersExpanded ? "" : "secondary-filters--collapsed"}">
            <div class="filters-row">
              <div class="chip-strip" role="group" aria-label="Suchmodus">
                <button
                  type="button"
                  class="fs-chip"
                  aria-pressed=${this.filter.searchMode === "local" ? "true" : "false"}
                  @click=${() => this.setSearchMode("local")}
                >
                  Lokal
                </button>
                <button
                  type="button"
                  class="fs-chip"
                  ?disabled=${!this.semanticSearchEnabled}
                  aria-pressed=${this.filter.searchMode === "semantic" ? "true" : "false"}
                  @click=${() => this.setSearchMode("semantic")}
                >
                  Semantisch
                </button>
                ${this.semanticSearchEnabled ? F : P`<span class="hint-text">Semantische Suche in Frigate deaktiviert</span>`}
              </div>

              ${this.filter.searchMode === "semantic" ? P`
                    <select
                      class="filter-select"
                      aria-label="Semantischer Suchtyp"
                      .value=${this.filter.semanticSearchType}
                      @change=${(e) => {
			let t = e.target.value;
			this.updateFilter({ semanticSearchType: t }), this.filter.searchText.trim() && this.executeSemanticSearch();
		}}
                    >
                      <option value="thumbnail">CLIP (Bildähnlichkeit)</option>
                      <option value="description">GenAI (Beschreibung)</option>
                    </select>
                  ` : F}
            </div>

            <div class="filters-row">
              <label class="chip-label" for="fs-cam-filter">Kamera</label>
              <select
                id="fs-cam-filter"
                class="filter-select"
                .value=${this.filter.camera}
                @change=${(e) => this.updateFilter({ camera: e.target.value })}
              >
                <option value="all">Alle Kameras</option>
                ${this.cameras.map((e) => P`<option value=${e.name}>${e.name}</option>`)}
              </select>

              <label class="chip-label" for="fs-zone-filter">Zone</label>
              <select
                id="fs-zone-filter"
                class="filter-select"
                .value=${this.filter.zone}
                @change=${(e) => this.updateFilter({ zone: e.target.value })}
              >
                <option value="all">Alle Zonen</option>
                ${this.zones.map((e) => P`<option value=${e}>${e}</option>`)}
              </select>

              <button
                type="button"
                class="fs-chip"
                aria-pressed=${this.filter.onlyUnreviewed ? "true" : "false"}
                @click=${() => this.updateFilter({ onlyUnreviewed: !this.filter.onlyUnreviewed })}
              >
                Nur Ungeprüfte
              </button>

              <button
                type="button"
                class="fs-chip"
                aria-pressed=${this.filter.onlyWithClip ? "true" : "false"}
                @click=${() => this.updateFilter({ onlyWithClip: !this.filter.onlyWithClip })}
              >
                Nur mit Clip
              </button>
              <button
                type="button"
                class="fs-chip"
                @click=${() => this.resetAllFilters()}
              >
                Filter zurücksetzen
              </button>
            </div>

            <div class="facets-grid">
              <div class="chip-strip">
                <span class="chip-label">Objekt:</span>
                <button
                  type="button"
                  class="fs-chip"
                  aria-pressed=${this.filter.label === "all" ? "true" : "false"}
                  @click=${() => this.updateFilter({ label: "all" })}
                >
                  Alle
                </button>
                ${this.labels.map((e) => P`
                    <button
                      type="button"
                      class="fs-chip"
                      aria-pressed=${this.filter.label === e ? "true" : "false"}
                      @click=${() => this.updateFilter({ label: this.filter.label === e ? "all" : e })}
                    >
                      ${e}
                    </button>
                  `)}

                ${this.availableSubLabels.length > 0 ? P`
                      <span class="chip-label">Sub-Label:</span>
                      ${this.availableSubLabels.map((e) => P`
                          <button
                            type="button"
                            class="fs-chip"
                            aria-pressed=${this.filter.subLabel === e ? "true" : "false"}
                            @click=${() => this.updateFilter({ subLabel: this.filter.subLabel === e ? "all" : e })}
                          >
                            ${e}
                          </button>
                        `)}
                    ` : F}
              </div>

              <div class="chip-strip" role="group" aria-label="Audio-Facettenfilter">
                <span class="chip-label">Audio:</span>
                ${this.availableAudioLabels.map((e) => P`
                    <button
                      type="button"
                      class="fs-chip"
                      aria-pressed=${this.filter.audioLabels.includes(e) ? "true" : "false"}
                      @click=${() => this.toggleFacetValue("audioLabels", e)}
                    >
                      ${e}
                    </button>
                  `)}
                <span class="chip-label">dB-Pegel:</span>
                ${u5.map((e) => P`
                    <button
                      type="button"
                      class="fs-chip"
                      aria-pressed=${this.filter.minAudioDbfs === e.value ? "true" : "false"}
                      @click=${() => this.updateFilter({ minAudioDbfs: e.value })}
                    >
                      ${e.label}
                    </button>
                  `)}
              </div>

              <div class="chip-strip" role="group" aria-label="KI-Facettenfilter">
                <span class="chip-label">Klassifikation:</span>
                ${this.availableClassifications.map((e) => P`
                    <button
                      type="button"
                      class="fs-chip"
                      aria-pressed=${this.filter.classifications.includes(e) ? "true" : "false"}
                      @click=${() => this.toggleFacetValue("classifications", e)}
                    >
                      ${e}
                    </button>
                  `)}

                <span class="chip-label">Face:</span>
                ${this.availableFaces.map((e) => P`
                    <button
                      type="button"
                      class="fs-chip"
                      aria-pressed=${this.filter.faces.includes(e) ? "true" : "false"}
                      @click=${() => this.toggleFacetValue("faces", e)}
                    >
                      ${e}
                    </button>
                  `)}

                <span class="chip-label">LPR:</span>
                ${this.availablePlates.map((e) => P`
                    <button
                      type="button"
                      class="fs-chip"
                      aria-pressed=${this.filter.plates.includes(e) ? "true" : "false"}
                      @click=${() => this.toggleFacetValue("plates", e)}
                    >
                      ${e}
                    </button>
                  `)}
              </div>
            </div>
          </div>`}

        ${this.filter.tab === "exports" ? P`
              <fs-export-vault
                .client=${this.client}
                .isAdmin=${this.isAdmin}
                .diskPolicy=${this.diskPolicy}
                .retentionDays=${this.retentionDays}
                .refreshKey=${this.exportVaultRefreshKey}
              ></fs-export-vault>
            ` : P`
              ${this.semanticLoading ? P`<div class="status-banner" role="status">Semantische Suche läuft…</div>` : F}
              ${this.semanticError ? P`<div class="status-banner status-banner--error" role="alert">${this.semanticError}</div>` : F}

              ${e.length === 0 ? P`
                    <div class="empty-state">
                      Keine Ereignisse für die aktiven Filter gefunden.
                    </div>
                  ` : P`
                    <div class="cards-grid">
                      ${e.map((e) => this.renderEventCard(e))}
                    </div>
                  `}
            `}

        <dialog
          class="clip-dialog"
          aria-label="Ereignis-Clip Wiedergabe"
          @click=${(e) => {
			e.target === e.currentTarget && this.closeClipDialog();
		}}
          @close=${() => {
			this.activeClipEvent = null;
		}}
        >
          ${this.renderClipDialogContent()}
        </dialog>
      </div>
    `;
	}
	renderEventCard(e) {
		let t = this.isEventAlert(e), n = L(e.snapshot_url) ?? L(e.thumbnail_url), r = ex(e.top_score || e.score), i = this.reviews.find((t) => !t.has_been_reviewed && t.camera === e.camera && Math.abs(t.start_time - e.start_time) <= 20), a = d5(e.description), o = !!this.expandedDescriptions[e.id], s = typeof e.search_distance == "number" && Number.isFinite(e.search_distance) ? Math.round(Math.max(0, Math.min(1, 1 - e.search_distance)) * 100) : null;
		return P`
      <article class="event-card ${t ? "event-card--alert" : ""}">
        <div class="card-head">
          <span class="fs-pill ${t ? "fs-pill--alert" : "fs-pill--detection"}">
            ${t ? "ALERT" : "DETECT"} · ${e.camera}
          </span>
          <span>${g8(e.start_time)}</span>
        </div>

        <div class="thumb-wrap">
          ${n ? P`
                <img
                  class="thumb"
                  src=${n}
                  loading="lazy"
                  alt=${`${e.label} auf ${e.camera}`}
                />
              ` : F}
        </div>

        <div class="meta-row">
          <span class="fs-pill">
            ${e.sub_label ? `${e.sub_label} (${e.label})` : e.label}
            ${r ? ` · ${r}` : ""}
          </span>
          ${e.event_type === "audio" || e.audio_dbfs != null ? P`
                <span class="fs-pill fs-pill--audio">
                  🔊 ${e.label}${typeof e.audio_dbfs == "number" ? ` · ${e.audio_dbfs.toFixed(1)} dBFS` : ""}
                </span>
              ` : F}
          ${(e.attributes ?? []).map((e) => P`<span class="fs-pill">${e}</span>`)}
          ${s === null ? F : P`
                <span class="fs-pill fs-pill--similarity">
                  Ähnlichkeit ${s} %${e.search_source ? ` · ${e.search_source}` : ""}
                </span>
              `}
          <span class="fs-pill">⏱ ${_8(e.start_time, e.end_time)}</span>
          ${e.retain_indefinitely ? P`<span class="fs-pill fs-pill--live">📌 Geschützt</span>` : F}
        </div>

        ${e.zones.length > 0 ? P`
              <div class="zones-line">
                Zonen: ${e.zones.join(" → ")}
              </div>
            ` : F}

        ${a.fullText ? P`
              <div class="genai-box">
                <div class="genai-header">
                  <span class="fs-pill fs-pill--genai" aria-label="KI-Zusammenfassung">GenAI</span>
                  ${a.truncated ? P`
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact"
                          @click=${() => {
			this.expandedDescriptions = {
				...this.expandedDescriptions,
				[e.id]: !o
			};
		}}
                        >
                          ${o ? "Weniger" : "Mehr anzeigen"}
                        </button>
                      ` : F}
                </div>
                <span>${o ? a.fullText : a.text}</span>
              </div>
            ` : F}

        <div class="card-actions">
          <button
            type="button"
            class="fs-btn fs-btn--compact fs-btn--primary"
            @click=${() => this.openClipDialog(e)}
          >
            ▶ ${e.has_clip ? "Clip" : "Ansicht"}
          </button>

          <button
            type="button"
            class="fs-btn fs-btn--compact"
            @click=${() => this.emit("fs-play-in-monitor", { event: e })}
          >
            📺 Im Player
          </button>

          <button
            type="button"
            class="fs-btn fs-btn--compact"
            aria-pressed=${e.retain_indefinitely ? "true" : "false"}
            @click=${() => this.emit("fs-retain-event", {
			eventId: e.id,
			retain: !e.retain_indefinitely
		})}
          >
            📌 ${e.retain_indefinitely ? "Behalten" : "Merken"}
          </button>

          ${i ? P`
                <button
                  type="button"
                  class="fs-btn fs-btn--compact"
                  @click=${() => this.emit("fs-mark-reviewed", { reviewIds: [i.id] })}
                >
                  ✓ Geprüft
                </button>
              ` : F}

          ${this.isAdmin ? P`
                <button
                  type="button"
                  class="fs-btn fs-btn--compact fs-btn--danger"
                  aria-label=${`Ereignis ${e.id} löschen`}
                  @click=${() => this.emit("fs-delete-event", { eventId: e.id })}
                >
                  🗑
                </button>
              ` : F}
        </div>
      </article>
    `;
	}
	renderClipDialogContent() {
		let e = this.activeClipEvent;
		if (!e) return F;
		let t = L(e.clip_url), n = L(e.snapshot_url) ?? L(e.thumbnail_url);
		return P`
      <div class="dialog-inner">
        <div class="dialog-head">
          <div>
            <strong>${e.camera}</strong> · ${e.sub_label ?? e.label} ·
            ${g8(e.start_time)}
          </div>
          <button
            type="button"
            class="fs-btn fs-btn--compact"
            @click=${() => this.closeClipDialog()}
          >
            ✕ Schließen
          </button>
        </div>

        ${t ? P`
              <video
                class="dialog-video"
                controls
                autoplay
                playsinline
                poster=${n ?? ""}
                src=${t}
              ></video>
            ` : n ? P`<img class="dialog-video" src=${n} alt=${e.camera} />` : P`<div class="empty-state">Kein Clip verfügbar.</div>`}

        ${(() => {
			let t = d5(e.description, 480);
			return t.fullText ? P`
                <div class="genai-box">
                  <div class="genai-header">
                    <span class="fs-pill fs-pill--genai" aria-label="KI-Zusammenfassung">GenAI</span>
                  </div>
                  <span>${t.fullText}</span>
                </div>
              ` : F;
		})()}
      </div>
    `;
	}
};
customElements.get("fs-event-explorer") || customElements.define("fs-event-explorer", p5);
// src/components/fs-system-status.ts
var m5 = class extends I {
	static {
		this.properties = {
			stats: { type: Object },
			cameras: { type: Array },
			version: { type: String },
			operationMode: { type: String }
		};
	}
	constructor() {
		super(), this.stats = null, this.cameras = [], this.version = "unknown", this.operationMode = "ui_bridge";
	}
	static {
		this.styles = [f8, o`
      :host {
        display: block;
        min-inline-size: 0;
        max-inline-size: 100%;
        overflow-x: hidden;
      }

      .status-shell {
        display: flex;
        flex-direction: column;
        gap: 10px;
        min-inline-size: 0;
        max-inline-size: 100%;
      }

      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(155px, 100%), 1fr));
        gap: 8px;
        min-inline-size: 0;
      }

      .kpi-card {
        padding: 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-surface);
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-inline-size: 0;
      }

      .kpi-label {
        font-size: 0.74rem;
        color: var(--fs-text-muted);
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      .kpi-value {
        font-size: 1.15rem;
        font-weight: 700;
        color: var(--fs-text-primary);
        overflow-wrap: anywhere;
      }

      .table-wrap {
        overflow-x: auto;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-surface);
        max-inline-size: 100%;
      }

      table {
        inline-size: 100%;
        border-collapse: collapse;
        font-size: 0.85rem;
      }

      th,
      td {
        padding: 8px 10px;
        text-align: start;
        border-block-end: 1px solid var(--fs-border-hairline);
      }

      th {
        color: var(--fs-text-muted);
        font-size: 0.74rem;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        background: var(--fs-bg-elevated);
      }

      .camera-cards {
        display: none;
      }

      .camera-card {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-surface);
        min-inline-size: 0;
      }

      .camera-card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .camera-card-meta {
        font-size: 0.8rem;
        color: var(--fs-text-secondary);
        overflow-wrap: anywhere;
      }

      @media (max-width: 720px) {
        .table-wrap {
          display: none;
        }

        .camera-cards {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
      }
    `];
	}
	render() {
		let e = nx(this.stats?.storage), t = this.stats?.disk_policy, n = t?.min_free_disk_percent ?? 5, r = t?.export_retention_days ?? 30, i = Math.round((100 - e.maxUsedPercent) * 10) / 10, a = t?.exports_blocked ?? (e.totalGiB > 0 && i < n), o = this.cameras.filter((e) => !e.enabled || e.camera_fps <= 0), s = Object.entries(this.stats?.detectors ?? {});
		return P`
      <div class="status-shell">
        ${e.level !== "ok" || a ? P`
              <div
                class="fs-banner ${e.level === "warning" && !a ? "fs-banner--warning" : ""}"
                role="alert"
              >
                <span>
                  ⚠ Massenspeicher Warnung (${e.criticalMount ?? "LXC"}):
                  ${e.maxUsedPercent}% belegt
                  (${e.usedGiB} / ${e.totalGiB} GiB)
                  ${a ? ` — Export-Schutz aktiv (< ${n}% frei)` : ""}
                </span>
                <span>Aufbewahrung / Exporte prüfen (max. ${r}d)</span>
              </div>
            ` : F}

        ${o.length > 0 ? P`
              <div class="fs-banner fs-banner--warning" role="status">
                <span>
                  ⚠ ${o.length} Kamera(s) offline / ohne Signal:
                  ${o.map((e) => e.name).join(", ")}
                </span>
              </div>
            ` : F}

        <div class="kpi-grid">
          <div class="kpi-card">
            <span class="kpi-label">Frigate Server</span>
            <span class="kpi-value">${this.version}</span>
            <span>Modus: ${this.operationMode}</span>
          </div>

          <div class="kpi-card">
            <span class="kpi-label">Laufzeit</span>
            <span class="kpi-value">${tx(this.stats?.service_uptime)}</span>
            <span>${this.cameras.length} Kameras konfiguriert</span>
          </div>

          <div class="kpi-card">
            <span class="kpi-label">Speicher</span>
            <span class="kpi-value">${e.maxUsedPercent}%</span>
            <span>
              ${e.usedGiB} / ${e.totalGiB} GiB · Min. ${n}% frei ·
              Max. ${r}d Exporte
            </span>
          </div>

          ${s.map(([e, t]) => P`
              <div class="kpi-card">
                <span class="kpi-label">Detektor · ${e}</span>
                <span class="kpi-value">
                  ${typeof t.inference_speed == "number" ? `${t.inference_speed.toFixed(1)} ms` : "--"}
                </span>
                <span>PID: ${t.pid ?? "--"}</span>
              </div>
            `)}
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kamera</th>
                <th>Status</th>
                <th>Kamera FPS</th>
                <th>Detect FPS</th>
                <th>Zonen</th>
                <th>Funktionen</th>
              </tr>
            </thead>
            <tbody>
              ${this.cameras.map((e) => {
			let t = e.enabled && e.camera_fps > 0;
			return P`
                  <tr>
                    <td><strong>${e.name}</strong></td>
                    <td>
                      <span
                        class="fs-pill ${t ? "fs-pill--live" : "fs-pill--offline"}"
                      >
                        <span class="fs-dot"></span>
                        ${t ? "Online" : "Offline"}
                      </span>
                    </td>
                    <td>${e.camera_fps.toFixed(1)} fps</td>
                    <td>${e.detection_fps.toFixed(1)} fps</td>
                    <td>${e.zones.join(", ") || "—"}</td>
                    <td>
                      ${[
				e.detect_enabled ? "Detect" : null,
				e.record_enabled ? "Record" : null,
				e.audio_enabled ? "Audio" : null,
				e.ptz.pan_tilt ? "PTZ" : null
			].filter(Boolean).join(" · ") || "—"}
                    </td>
                  </tr>
                `;
		})}
            </tbody>
          </table>
        </div>

        <div class="camera-cards" aria-label="Kamera-Statusliste">
          ${this.cameras.map((e) => {
			let t = e.enabled && e.camera_fps > 0, n = [
				e.detect_enabled ? "Detect" : null,
				e.record_enabled ? "Record" : null,
				e.audio_enabled ? "Audio" : null,
				e.ptz.pan_tilt ? "PTZ" : null
			].filter(Boolean).join(" · ") || "—";
			return P`
              <article class="camera-card">
                <div class="camera-card-head">
                  <strong>${e.name}</strong>
                  <span
                    class="fs-pill ${t ? "fs-pill--live" : "fs-pill--offline"}"
                  >
                    <span class="fs-dot"></span>
                    ${t ? "Online" : "Offline"}
                  </span>
                </div>
                <div class="camera-card-meta">
                  Kamera: ${e.camera_fps.toFixed(1)} fps · Detect: ${e.detection_fps.toFixed(1)} fps
                </div>
                <div class="camera-card-meta">
                  Zonen: ${e.zones.join(", ") || "—"} · ${n}
                </div>
              </article>
            `;
		})}
        </div>
      </div>
    `;
	}
};
customElements.get("fs-system-status") || customElements.define("fs-system-status", m5);
// src/state/live-push-reducer.ts
var h5 = 45e3;
function g5() {
	return {
		config: null,
		events: [],
		reviews: [],
		stats: null,
		liveCameraStatus: {},
		aiBadgesByCamera: {},
		frigateOnline: !0
	};
}
function _5(e) {
	switch (e) {
		case "detect": return "detect";
		case "recordings":
		case "record": return "record";
		case "snapshots": return "snapshots";
		case "audio": return "audio";
		case "review_alerts":
		case "alerts": return "alerts";
		default: return null;
	}
}
function e7(e, t, n) {
	switch (t) {
		case "detect": return {
			...e,
			detect_enabled: n
		};
		case "record": return {
			...e,
			record_enabled: n
		};
		case "snapshots": return {
			...e,
			snapshots_enabled: n
		};
		case "audio": return {
			...e,
			audio_enabled: n
		};
		case "alerts": return {
			...e,
			review_alerts_enabled: n
		};
	}
}
function t7(e, t) {
	return !e || e.cameras.some((e) => e.name === t);
}
function n7(e) {
	if (typeof e == "string") {
		let t = e.toLowerCase();
		if (t === "car" || t === "license_plate" || t === "vehicle") return "lpr";
		if (t === "person" || t === "face") return "face";
	}
	return "classification";
}
function r7(e) {
	if (typeof e != "string") return "classification";
	let t = e.toLowerCase();
	return t === "face" ? "face" : t === "lpr" || t === "license_plate" ? "lpr" : t === "description" ? "description" : "classification";
}
function i7(e, t, n, r) {
	let i = (e[t] ?? []).filter((e) => e.expiresAtMs > r && (e.type !== n.type || e.label !== n.label)), a = {
		...n,
		updatedAtMs: r,
		expiresAtMs: r + h5
	};
	return {
		...e,
		[t]: [a, ...i].slice(0, 4)
	};
}
function a7(e, t) {
	let n = !1, r = {};
	for (let [i, a] of Object.entries(e)) {
		let e = a.filter((e) => e.expiresAtMs > t);
		e.length !== a.length && (n = !0), e.length > 0 && (r[i] = e);
	}
	return n ? r : e;
}
function o7(e, t, n) {
	return e[t] ?? {
		motionActive: !1,
		activeObjects: {},
		lastUpdatedMs: n
	};
}
function s7(e, t, n = Date.now()) {
	let r = t.payload ?? {}, i = (t.type ?? t.event_type ?? "").toLowerCase();
	if (t.channel === "events") {
		let t = typeof r.id == "string" ? r.id : null;
		if (i === "delete" && t) return {
			state: {
				...e,
				events: e.events.filter((e) => e.id !== t)
			},
			invalidateTimelineSegments: !0
		};
		let a = typeof r.camera == "string" ? r.camera : null;
		if (!a || !t || !t7(e.config, a)) return { state: e };
		let o = r, s = Array.isArray(r.zones) ? r.zones.filter((e) => typeof e == "string") : [], c = e.aiBadgesByCamera;
		if (typeof r.sub_label == "string" && r.sub_label.trim().length > 0) {
			let e = r.sub_label.trim(), i = typeof r.top_score == "number" ? r.top_score : typeof r.score == "number" ? r.score : void 0;
			c = i7(c, a, {
				id: `${t}:sub_label`,
				type: n7(r.label),
				label: e,
				score: i
			}, n);
		}
		return {
			state: {
				...e,
				events: function(e, t) {
					let n = [t, ...e.filter((e) => e.id !== t.id)];
					return n.sort((e, t) => (t.start_time ?? 0) - (e.start_time ?? 0)), n.slice(0, 100);
				}(e.events, o),
				aiBadgesByCamera: c
			},
			highlightZones: s.length > 0 ? {
				camera: a,
				zones: s
			} : void 0,
			invalidateTimelineSegments: !0
		};
	}
	if (t.channel === "reviews") {
		let t = typeof r.id == "string" ? r.id : null;
		if (i === "delete" && t) return { state: {
			...e,
			reviews: e.reviews.filter((e) => e.id !== t)
		} };
		let n = typeof r.camera == "string" ? r.camera : null;
		if (!t || !n || !t7(e.config, n)) return { state: e };
		let a = r;
		return { state: {
			...e,
			reviews: function(e, t) {
				let n = [t, ...e.filter((e) => e.id !== t.id)];
				return n.sort((e, t) => (t.start_time ?? 0) - (e.start_time ?? 0)), n.slice(0, 100);
			}(e.reviews, a)
		} };
	}
	if (t.channel === "tracked_objects") {
		let t = typeof r.camera == "string" ? r.camera : null;
		if (!t || !t7(e.config, t)) return { state: e };
		let i = typeof r.id == "string" ? r.id : `tracked-${n}`, a = r7(r.type), o = typeof r.name == "string" ? r.name.trim() : "", s = typeof r.text == "string" ? r.text.trim() : "", c = o || s, l = typeof r.score == "number" ? r.score : void 0, u = e.aiBadgesByCamera;
		a !== "description" && c.length > 0 && (u = i7(u, t, {
			id: i,
			type: a,
			label: c,
			score: l
		}, n));
		let d = e.events;
		if (typeof r.id == "string") {
			let t = e.events.findIndex((e) => e.id === r.id);
			if (t !== -1) {
				let n = e.events[t], r = a === "description" && s ? {
					...n,
					description: s
				} : c ? {
					...n,
					sub_label: c
				} : n;
				r !== n && (d = [...e.events], d[t] = r);
			}
		}
		return { state: {
			...e,
			events: d,
			aiBadgesByCamera: u
		} };
	}
	if (t.channel === "stats") {
		let t = r, n = r.cameras && typeof r.cameras == "object" ? r.cameras : null, i = e.config, a = [];
		if (e.config && n) {
			let t = e.config.cameras.map((e) => {
				let t = n[e.name];
				if (!t || typeof t != "object") return e;
				let r = typeof t.camera_fps == "number" ? t.camera_fps : e.camera_fps, i = typeof t.detection_fps == "number" ? t.detection_fps : e.detection_fps;
				return r !== e.camera_fps || i !== e.detection_fps ? (a.push(e.name), {
					...e,
					camera_fps: r,
					detection_fps: i
				}) : e;
			});
			a.length > 0 && (i = {
				...e.config,
				cameras: t
			});
		}
		return {
			state: {
				...e,
				stats: t,
				config: i
			},
			statsUpdatedCameras: a.length > 0 ? a : void 0
		};
	}
	if (t.channel === "camera_state") {
		let t = typeof r.camera == "string" ? r.camera : null, i = typeof r.feature == "string" ? r.feature : null, a = r.value;
		if (!t || !i) return { state: e };
		if (t === "*") return e.config?.birdseye ? i === "birdseye" && typeof a == "boolean" ? { state: {
			...e,
			config: {
				...e.config,
				birdseye: {
					...e.config.birdseye,
					enabled: a
				}
			}
		} } : i === "birdseye_mode" && typeof a == "string" ? { state: {
			...e,
			config: {
				...e.config,
				birdseye: {
					...e.config.birdseye,
					mode: a.toLowerCase()
				}
			}
		} } : { state: e } : { state: e };
		if (!t7(e.config, t)) return { state: e };
		if (i === "motion_active" && typeof a == "boolean") {
			let r = o7(e.liveCameraStatus, t, n);
			return { state: {
				...e,
				liveCameraStatus: {
					...e.liveCameraStatus,
					[t]: {
						...r,
						motionActive: a,
						lastUpdatedMs: n
					}
				}
			} };
		}
		if (i === "active_count") {
			let i = typeof r.object_label == "string" && r.object_label ? r.object_label : "object", o = typeof r.count == "number" ? Math.max(0, Math.floor(r.count)) : typeof a == "number" ? Math.max(0, Math.floor(a)) : 0, s = o7(e.liveCameraStatus, t, n), c = { ...s.activeObjects };
			return o > 0 ? c[i] = o : delete c[i], { state: {
				...e,
				liveCameraStatus: {
					...e.liveCameraStatus,
					[t]: {
						...s,
						activeObjects: c,
						lastUpdatedMs: n
					}
				}
			} };
		}
		if ((i === "audio_dBFS" || i === "audio_rms") && typeof a == "number") {
			let r = o7(e.liveCameraStatus, t, n);
			return { state: {
				...e,
				liveCameraStatus: {
					...e.liveCameraStatus,
					[t]: {
						...r,
						audioDbfs: a,
						lastUpdatedMs: n
					}
				}
			} };
		}
		if (typeof a == "boolean" && e.config) {
			let n = _5(i), r = !1, o = e.config.cameras.map((e) => e.name === t ? n ? (r = !0, e7(e, n, a)) : i === "enabled" ? (r = !0, {
				...e,
				enabled: a
			}) : i === "motion" ? (r = !0, {
				...e,
				motion_enabled: a
			}) : i === "review_detections" ? (r = !0, {
				...e,
				review_detections_enabled: a
			}) : e : e);
			if (r) return { state: {
				...e,
				config: {
					...e.config,
					cameras: o
				}
			} };
		}
		return { state: e };
	}
	if (t.channel === "availability") {
		let t = typeof r.online == "boolean", n = typeof r.status == "string";
		if (!t && !n) return { state: e };
		let i = t ? r.online : r.status === "online", a = !e.frigateOnline;
		return {
			state: {
				...e,
				frigateOnline: i
			},
			triggerSoftResync: a && i
		};
	}
	return { state: e };
}
// src/utils/keyboard-shortcuts.ts
var c7 = /* @__PURE__ */ new Set([
	"button",
	"tab",
	"slider",
	"menuitem",
	"switch",
	"checkbox"
]);
function l7(e) {
	return e.code === "Space" || e.key === " ";
}
function u7(e) {
	let t = typeof e.composedPath == "function" ? e.composedPath() : e.target ? [e.target] : [], n = l7(e), r = e.key === "ArrowLeft" || e.key === "ArrowRight";
	for (let e of t) {
		if (!e || typeof e != "object") continue;
		let t = e, i = typeof t.tagName == "string" ? t.tagName.toUpperCase() : "";
		if (!i) continue;
		if (i === "DIALOG" && t.hasAttribute?.("open") || i === "INPUT" || i === "TEXTAREA" || i === "SELECT" || t.isContentEditable || t.getAttribute?.("contenteditable") === "true") return !0;
		let a = t.getAttribute?.("role")?.toLowerCase() ?? "";
		if (n && (i === "BUTTON" || i === "A" && t.hasAttribute?.("href") || c7.has(a)) || r && (a === "toolbar" || a === "slider")) return !0;
	}
	return !1;
}
function d7(e, t) {
	return e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || u7(e) || t.activeTab !== "monitor" ? null : e.key === "l" || e.key === "L" ? { type: "return_live" } : l7(e) ? { type: "toggle_play_pause" } : e.key === "ArrowLeft" ? {
		type: "seek_step",
		deltaSeconds: e.shiftKey ? -30 : -10
	} : e.key === "ArrowRight" ? {
		type: "seek_step",
		deltaSeconds: e.shiftKey ? 30 : 10
	} : e.key === "b" || e.key === "B" ? { type: "toggle_birdseye" } : e.key === "m" || e.key === "M" ? { type: "toggle_mute" } : e.key === "1" || e.key === "2" || e.key === "3" || e.key === "4" ? {
		type: "focus_camera",
		index: Number(e.key) - 1
	} : e.key === "Escape" && t.hasFocusedCamera ? { type: "escape" } : null;
}
// src/components/fs-monitor-panel.ts
var f7 = class extends I {
	static {
		this.properties = {
			hass: { type: Object },
			narrow: { type: Boolean },
			activeTab: {
				type: String,
				state: !0
			},
			layoutMode: {
				type: String,
				state: !0
			},
			focusedCamera: {
				type: String,
				state: !0
			},
			selectedCamera: {
				type: String,
				state: !0
			},
			cameraSearch: {
				type: String,
				state: !0
			},
			drawerFilter: {
				type: String,
				state: !0
			},
			drawerOpen: {
				type: Boolean,
				state: !0
			},
			railOpen: {
				type: Boolean,
				state: !0
			},
			loading: {
				type: Boolean,
				state: !0
			},
			errorMessage: {
				type: String,
				state: !0
			},
			config: {
				type: Object,
				state: !0
			},
			events: {
				type: Array,
				state: !0
			},
			reviews: {
				type: Array,
				state: !0
			},
			stats: {
				type: Object,
				state: !0
			},
			segments: {
				type: Array,
				state: !0
			},
			segmentsByCamera: {
				type: Object,
				state: !0
			},
			syncPlayback: {
				type: Object,
				state: !0
			},
			birdseyeStatus: {
				type: Object,
				state: !0
			},
			liveAnnouncement: {
				type: String,
				state: !0
			},
			playbackEventsByCamera: {
				type: Object,
				state: !0
			},
			timelineTimestamp: {
				type: Number,
				state: !0
			},
			isLive: {
				type: Boolean,
				state: !0
			},
			zoomMinutes: {
				type: Number,
				state: !0
			},
			selectedZoneFilter: {
				type: Object,
				state: !0
			},
			highlightedZonesByCamera: {
				type: Object,
				state: !0
			},
			liveCameraStatus: {
				type: Object,
				state: !0
			},
			aiBadgesByCamera: {
				type: Object,
				state: !0
			},
			frigateOnline: {
				type: Boolean,
				state: !0
			},
			pushActive: {
				type: Boolean,
				state: !0
			},
			exportDialog: {
				type: Object,
				state: !0
			},
			eventsSubTab: {
				type: String,
				state: !0
			},
			exportVaultRefreshKey: {
				type: Number,
				state: !0
			}
		};
	}
	constructor() {
		super(), this.loadedForHass = !1, this.previousLayoutBeforeBirdseye = "2x2", this.unsubscribeEvents = null, this.subscribingPromise = null, this.liveTickTimer = null, this.syntheticVodTimer = null, this.fallbackPollTimer = null, this.badgePruneTimer = null, this.segmentCache = /* @__PURE__ */ new Map(), this.segmentInFlight = /* @__PURE__ */ new Map(), this.zoneHighlightTimers = /* @__PURE__ */ new Map(), this.keydownHandler = (e) => {
			let t = d7(e, {
				activeTab: this.activeTab,
				hasFocusedCamera: !!this.focusedCamera
			});
			if (t) switch (t.type) {
				case "return_live":
					this.returnToLive();
					break;
				case "toggle_play_pause":
					e.preventDefault(), this.handleTogglePause(new CustomEvent("fs-toggle-pause", { detail: {} }));
					break;
				case "seek_step":
					e.preventDefault(), this.stepTimeline(t.deltaSeconds);
					break;
				case "toggle_birdseye":
					this.toggleBirdseyeLayout();
					break;
				case "toggle_mute":
					this.toggleSelectedCameraMute();
					break;
				case "focus_camera": {
					let e = this.cameras[t.index];
					e && (this.focusedCamera = e.name, this.selectedCamera = e.name);
					break;
				}
				case "escape": this.focusedCamera = null;
			}
		}, this.visibilityChangeHandler = () => {
			document.visibilityState === "hidden" ? this.stopFallbackPollTimer() : this.syncPollingFallback();
		}, this.onlineHandler = () => {
			this.loadAll();
		}, this.handleExportRangeRequest = (e) => {
			let { camera: t, startTs: n, endTs: r } = e.detail;
			this.exportDialog = {
				camera: t,
				startTs: n,
				endTs: r,
				name: `${t} ${h8(n)}`,
				source: "recordings",
				chapters: "recording_segments",
				submitting: !1,
				error: null
			};
		}, this.narrow = !1, this.activeTab = "monitor", this.layoutMode = "2x2", this.focusedCamera = null, this.selectedCamera = null, this.cameraSearch = "", this.drawerFilter = "all", this.drawerOpen = !0, this.railOpen = !1, this.loading = !1, this.errorMessage = null, this.config = null, this.events = [], this.reviews = [], this.stats = null, this.segments = [], this.segmentsByCamera = {};
		let e = Math.floor(Date.now() / 1e3);
		this.syncPlayback = mb(e, 60), this.birdseyeStatus = null, this.liveAnnouncement = "", this.playbackEventsByCamera = {}, this.timelineTimestamp = e, this.isLive = !0, this.zoomMinutes = 60, this.selectedZoneFilter = null, this.highlightedZonesByCamera = {};
		let t = g5();
		this.liveCameraStatus = t.liveCameraStatus, this.aiBadgesByCamera = t.aiBadgesByCamera, this.frigateOnline = t.frigateOnline, this.pushActive = !1, this.exportDialog = null, this.eventsSubTab = "all", this.exportVaultRefreshKey = 0;
	}
	static {
		this.styles = [f8, o`
      :host {
        display: block;
        min-block-size: 100dvh;
        min-inline-size: 0;
        max-inline-size: 100%;
        overflow-x: clip;
        background: var(--fs-bg-canvas);
        color: var(--fs-text-primary);
      }

      .app-shell {
        display: grid;
        grid-template-rows: auto 1fr;
        min-block-size: 100dvh;
        min-inline-size: 0;
        max-inline-size: 100%;
      }

      .topbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 6px 10px;
        background: var(--fs-bg-surface);
        border-block-end: 1px solid var(--fs-border-hairline);
        min-inline-size: 0;
      }

      .brand {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.92rem;
        font-weight: 800;
        letter-spacing: 0.03em;
      }

      .nav-tabs,
      .topbar-right {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        min-inline-size: 0;
      }

      .workspace {
        display: grid;
        grid-template-columns: 210px minmax(0, 1fr) 280px;
        gap: 8px;
        padding: 8px;
        align-items: start;
        min-inline-size: 0;
        max-inline-size: 100%;
      }

      .workspace--no-drawer {
        grid-template-columns: 210px minmax(0, 1fr);
      }

      .rail,
      .drawer {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 8px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-surface);
        min-inline-size: 0;
      }

      .section-title {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 0.8rem;
        font-weight: 800;
        letter-spacing: 0.04em;
        color: var(--fs-text-muted);
        text-transform: uppercase;
      }

      .cam-search {
        inline-size: 100%;
        min-block-size: 34px;
        padding: 6px 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid rgba(255, 255, 255, 0.08);
        background: rgba(255, 255, 255, 0.04);
        color: var(--fs-text-primary);
        font-size: 0.8rem;
      }

      .cam-list {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }

      .cam-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        inline-size: 100%;
        text-align: start;
        background: transparent;
        border-color: transparent;
        min-block-size: 34px;
        padding: 5px 8px;
      }

      .stage {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-inline-size: 0;
        max-inline-size: 100%;
      }

      .stage-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 6px 8px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-surface);
      }

      .toolbar-group {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }

      .grid-1x1 {
        display: grid;
        grid-template-columns: 1fr;
        gap: 8px;
      }

      .grid-2x2 {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }

      .grid-1plus3 {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }

      .grid-1plus3 > :first-child {
        grid-column: 1 / -1;
      }

      .drawer-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
        max-block-size: 66dvh;
        overflow-y: auto;
        overscroll-behavior: contain;
      }

      .drawer-item {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-elevated);
      }

      .drawer-item-row {
        display: flex;
        gap: 8px;
        align-items: center;
      }

      .drawer-thumb {
        inline-size: 76px;
        block-size: 48px;
        border-radius: 6px;
        object-fit: cover;
        background: #05080f;
        flex-shrink: 0;
      }

      .drawer-meta {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-inline-size: 0;
        font-size: 0.82rem;
      }

      .drawer-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .disk-box {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-elevated);
        font-size: 0.82rem;
      }

      .disk-meter {
        inline-size: 100%;
        block-size: 8px;
        border-radius: 999px;
        background: #0b1220;
        overflow: clip;
      }

      .disk-fill {
        block-size: 100%;
        background: var(--fs-accent-live);
      }

      .disk-fill--warning {
        background: var(--fs-detection);
      }

      .disk-fill--critical {
        background: var(--fs-alert);
      }

      .content-page {
        padding: 8px 10px;
        min-inline-size: 0;
        max-inline-size: 100%;
      }

      .mobile-rail-toggle {
        display: none;
      }

      @media (max-width: 1180px) {
        .workspace,
        .workspace--no-drawer {
          grid-template-columns: 200px minmax(0, 1fr);
        }

        .drawer {
          grid-column: 1 / -1;
        }
      }

      @media (max-width: 820px) {
        .mobile-rail-toggle {
          display: inline-flex;
        }

        .workspace,
        .workspace--no-drawer {
          grid-template-columns: 1fr;
          padding: 4px;
          gap: 6px;
        }

        .content-page {
          padding: 6px;
        }

        .rail--collapsed {
          display: none;
        }

        .grid-2x2,
        .grid-1plus3 {
          grid-template-columns: 1fr;
        }
      }

      .show-sm {
        display: none;
      }

      @media (max-width: 640px) {
        .topbar {
          padding: 6px 8px;
          gap: 6px;
        }

        .brand {
          font-size: 0.84rem;
          gap: 6px;
        }

        .nav-tabs {
          order: 3;
          inline-size: 100%;
          justify-content: stretch;
        }

        .nav-tabs .fs-segmented__btn {
          flex: 1 1 0;
          padding: 4px 6px;
          font-size: 0.74rem;
          min-inline-size: 0;
        }

        .hide-sm {
          display: none;
        }

        .show-sm {
          display: inline;
        }

        .topbar-right .fs-pill {
          padding: 3px 7px;
          font-size: 0.7rem;
        }
      }

      .export-modal {
        border: 1px solid var(--fs-border-subtle);
        border-radius: var(--fs-radius-md);
        background: var(--fs-bg-surface);
        color: var(--fs-text-primary);
        padding: 18px;
        max-inline-size: 460px;
        inline-size: min(460px, 92vw);
      }

      .export-modal::backdrop {
        background: rgba(2, 6, 23, 0.72);
      }

      .export-form {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .export-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 0.85rem;
      }

      .export-field input,
      .export-field select {
        padding: 8px 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-canvas);
        color: var(--fs-text-primary);
      }

      .export-dialog-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 6px;
      }

      .export-warning {
        padding: 8px 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid rgba(248, 113, 113, 0.55);
        background: rgba(248, 113, 113, 0.14);
        color: #fecaca;
        font-size: 0.82rem;
      }
    `];
	}
	connectedCallback() {
		super.connectedCallback(), window.addEventListener("keydown", this.keydownHandler), document.addEventListener("visibilitychange", this.visibilityChangeHandler), window.addEventListener("online", this.onlineHandler), this.startTimers(), this.hass && !this.loadedForHass && this.loadAll();
	}
	disconnectedCallback() {
		window.removeEventListener("keydown", this.keydownHandler), document.removeEventListener("visibilitychange", this.visibilityChangeHandler), window.removeEventListener("online", this.onlineHandler), this.stopTimers(), this.stopFallbackPollTimer(), this.unsubscribeEvents?.(), this.unsubscribeEvents = null, this.subscribingPromise = null, this.pushActive = !1;
		for (let e of this.zoneHighlightTimers.values()) clearTimeout(e);
		this.zoneHighlightTimers.clear(), super.disconnectedCallback();
	}
	updated(e) {
		e.has("hass") && this.hass && !this.loadedForHass && this.loadAll();
	}
	get client() {
		return this.hass ? new mt(this.hass) : null;
	}
	get cameras() {
		return this.config?.cameras ?? [];
	}
	get filteredRailCameras() {
		let e = this.cameraSearch.trim().toLowerCase();
		return e ? this.cameras.filter((t) => t.name.toLowerCase().includes(e)) : this.cameras;
	}
	get visibleGridCameras() {
		if (this.focusedCamera) {
			let e = this.cameras.find((e) => e.name === this.focusedCamera);
			return e ? [e] : this.cameras;
		}
		if (this.layoutMode === "1x1") {
			let e = this.cameras.find((e) => e.name === this.selectedCamera) ?? this.cameras[0];
			return e ? [e] : [];
		}
		return this.layoutMode === "birdseye" || this.layoutMode, this.cameras.slice(0, 4);
	}
	get vodTargetCameras() {
		if (this.syncPlayback.coupled || this.focusedCamera) return this.visibleGridCameras;
		let e = this.focusedCamera ?? this.selectedCamera ?? this.cameras[0]?.name, t = this.cameras.find((t) => t.name === e);
		return t ? [t] : this.visibleGridCameras.slice(0, 1);
	}
	startTimers() {
		this.stopTimers(), this.liveTickTimer = setInterval(() => {
			if (this.syncPlayback.mode === "live" && !this.syncPlayback.scrubbing) {
				let e = Math.floor(Date.now() / 1e3), t = lb[this.zoomMinutes] ?? 3600;
				this.syncPlayback = {
					...this.syncPlayback,
					anchorTimestamp: e,
					windowStart: Math.max(0, e - t),
					windowEnd: e
				}, this.timelineTimestamp = e;
			}
		}, 1e3), this.syntheticVodTimer = setInterval(() => {
			if (this.syncPlayback.mode !== "vod" || this.syncPlayback.paused || this.vodTargetCameras.some((e) => e.name === this.syncPlayback.leaderCamera && e.record_enabled && _b(this.segmentsByCamera[e.name], this.syncPlayback.anchorTimestamp))) return;
			let e = this.syncPlayback.anchorTimestamp + .25 * this.syncPlayback.playbackRate;
			n8(e, Math.floor(Date.now() / 1e3)) ? this.returnToLive() : (this.syncPlayback = {
				...this.syncPlayback,
				anchorTimestamp: e
			}, this.timelineTimestamp = e);
		}, 250), this.badgePruneTimer = setInterval(() => {
			let e = a7(this.aiBadgesByCamera, Date.now());
			e !== this.aiBadgesByCamera && (this.aiBadgesByCamera = e);
		}, 5e3);
	}
	stopTimers() {
		this.liveTickTimer !== null && (clearInterval(this.liveTickTimer), this.liveTickTimer = null), this.syntheticVodTimer !== null && (clearInterval(this.syntheticVodTimer), this.syntheticVodTimer = null), this.badgePruneTimer !== null && (clearInterval(this.badgePruneTimer), this.badgePruneTimer = null);
	}
	stopFallbackPollTimer() {
		this.fallbackPollTimer !== null && (clearInterval(this.fallbackPollTimer), this.fallbackPollTimer = null);
	}
	syncPollingFallback() {
		this.config?.mqtt_connected && this.pushActive || document.visibilityState === "hidden" || !this.hass ? this.stopFallbackPollTimer() : this.fallbackPollTimer === null && (this.fallbackPollTimer = setInterval(() => {
			document.visibilityState !== "hidden" && this.pollFallbackSnapshot();
		}, 3e4));
	}
	async pollFallbackSnapshot() {
		let e = this.client;
		if (e) try {
			let [t, n, r] = await Promise.all([
				e.listEvents({ limit: 50 }),
				e.listReviews({ limit: 50 }),
				e.getSystemStats()
			]);
			this.events = t, this.reviews = n, this.stats = r;
		} catch {}
	}
	async loadAll() {
		let e = this.client;
		if (e) {
			this.loadedForHass = !0, this.loading = !0, this.errorMessage = null;
			try {
				let [t, n, r, i] = await Promise.all([
					e.getConfig(),
					e.listEvents({ limit: 50 }),
					e.listReviews({ limit: 50 }),
					e.getSystemStats()
				]);
				this.config = t, this.events = n, this.reviews = r, this.stats = i, !this.selectedCamera && t.cameras.length > 0 && (this.selectedCamera = t.cameras[0].name), await this.loadSegmentsForVisibleCameras(), this.layoutMode === "birdseye" && await this.loadBirdseyeStatus(), await this.ensureEventSubscription(), this.syncPollingFallback();
			} catch (e) {
				this.errorMessage = e instanceof Error ? e.message : "Fehler beim Laden der Frigate-Daten";
			} finally {
				this.loading = !1;
			}
		}
	}
	async ensureEventSubscription() {
		if (this.unsubscribeEvents) {
			this.pushActive = !0;
			return;
		}
		if (!this.hass?.connection?.subscribeMessage) {
			this.pushActive = !1;
			return;
		}
		if (this.subscribingPromise) return this.subscribingPromise;
		let e = this.client;
		if (e) return this.subscribingPromise = (async () => {
			try {
				this.unsubscribeEvents = await e.subscribeEvents([
					"events",
					"reviews",
					"tracked_objects",
					"stats",
					"camera_state",
					"availability"
				], (e) => this.handleWsPushMessage(e)), this.pushActive = !0;
			} catch {
				this.pushActive = !1;
			} finally {
				this.subscribingPromise = null, this.syncPollingFallback();
			}
		})(), this.subscribingPromise;
	}
	handleWsPushMessage(e) {
		let t = s7({
			config: this.config,
			events: this.events,
			reviews: this.reviews,
			stats: this.stats,
			liveCameraStatus: this.liveCameraStatus,
			aiBadgesByCamera: this.aiBadgesByCamera,
			frigateOnline: this.frigateOnline
		}, e, Date.now()), n = t.state;
		n.config !== this.config && (this.config = n.config), n.events !== this.events && (this.events = n.events), n.reviews !== this.reviews && (this.reviews = n.reviews), n.stats !== this.stats && (this.stats = n.stats), n.liveCameraStatus !== this.liveCameraStatus && (this.liveCameraStatus = n.liveCameraStatus), n.aiBadgesByCamera !== this.aiBadgesByCamera && (this.aiBadgesByCamera = n.aiBadgesByCamera), n.frigateOnline !== this.frigateOnline && (this.frigateOnline = n.frigateOnline), t.highlightZones && this.highlightCameraZones(t.highlightZones.camera, t.highlightZones.zones, 8e3), t.invalidateTimelineSegments && this.segmentCache.clear(), t.triggerSoftResync && this.loadAll();
	}
	highlightCameraZones(e, t, n) {
		let r = this.zoneHighlightTimers.get(e);
		r !== void 0 && clearTimeout(r), this.highlightedZonesByCamera = {
			...this.highlightedZonesByCamera,
			[e]: t
		};
		let i = setTimeout(() => {
			this.zoneHighlightTimers.delete(e);
			let t = { ...this.highlightedZonesByCamera };
			delete t[e], this.highlightedZonesByCamera = t;
		}, n);
		this.zoneHighlightTimers.set(e, i);
	}
	handleZoneSelect(e) {
		let { camera: t, zone: n, selected: r } = e.detail;
		r ? (this.selectedZoneFilter = {
			camera: t,
			zone: n
		}, this.drawerOpen = !0) : this.selectedZoneFilter = null;
	}
	async fetchCameraSegmentsCached(e, t, n) {
		let r = this.client;
		if (!r) return [];
		let i = `${e}:${this.zoomMinutes}:${Math.floor(t / 60)}`, a = Date.now(), o = this.segmentCache.get(i);
		if (o && a - o.fetchedAtMs < 6e4) return o.segments;
		let s = this.segmentInFlight.get(i);
		if (s) return s;
		let c = r.getRecordingSegments(e, t, n).then((e) => (this.segmentCache.set(i, {
			segments: e,
			fetchedAtMs: Date.now()
		}), this.segmentInFlight.delete(i), e)).catch(() => (this.segmentInFlight.delete(i), this.segmentsByCamera[e] ?? []));
		return this.segmentInFlight.set(i, c), c;
	}
	async loadSegmentsForVisibleCameras() {
		if (!this.client) return;
		let e = this.layoutMode === "birdseye" ? this.cameras.slice(0, 8) : this.visibleGridCameras;
		if (e.length === 0) return;
		let t = Math.floor(Date.now() / 1e3), n = lb[this.zoomMinutes] ?? 3600, r = this.syncPlayback.mode === "vod" ? this.syncPlayback.windowStart : t - n, i = this.syncPlayback.mode === "vod" ? this.syncPlayback.windowEnd : t, a = await Promise.allSettled(e.map(async (e) => ({
			camera: e.name,
			segments: await this.fetchCameraSegmentsCached(e.name, r, i)
		}))), o = { ...this.segmentsByCamera };
		for (let e of a) e.status === "fulfilled" && (o[e.value.camera] = e.value.segments);
		this.segmentsByCamera = o;
		let s = this.focusedCamera ?? this.selectedCamera ?? e[0]?.name;
		this.segments = (s ? o[s] : void 0) ?? [];
	}
	async loadBirdseyeStatus() {
		let e = this.client;
		if (e) try {
			let t = await e.getBirdseye();
			this.birdseyeStatus = t;
		} catch {}
	}
	setLayoutMode(e) {
		e !== "birdseye" && (this.previousLayoutBeforeBirdseye = e), this.focusedCamera = null, this.layoutMode = e, this.loadSegmentsForVisibleCameras(), e === "birdseye" && this.loadBirdseyeStatus();
	}
	toggleBirdseyeLayout() {
		this.layoutMode === "birdseye" && !this.focusedCamera ? this.setLayoutMode(this.previousLayoutBeforeBirdseye) : this.setLayoutMode("birdseye");
	}
	async handleBirdseyeMode(e) {
		let t = this.client;
		if (t) try {
			await t.setBirdseyeMode(e.detail.mode), this.config?.birdseye && (this.config = {
				...this.config,
				birdseye: {
					...this.config.birdseye,
					mode: e.detail.mode
				}
			}), this.birdseyeStatus &&= {
				...this.birdseyeStatus,
				birdseye: {
					...this.birdseyeStatus.birdseye,
					mode: e.detail.mode
				}
			};
		} catch (e) {
			this.errorMessage = e instanceof Error ? e.message : "Birdseye-Modus Update fehlgeschlagen";
		}
	}
	async handleBirdseyeToggle(e) {
		let t = this.client;
		if (t) try {
			await t.toggleBirdseye(e.detail.enabled), this.config?.birdseye && (this.config = {
				...this.config,
				birdseye: {
					...this.config.birdseye,
					enabled: e.detail.enabled
				}
			}), this.birdseyeStatus &&= {
				...this.birdseyeStatus,
				birdseye: {
					...this.birdseyeStatus.birdseye,
					enabled: e.detail.enabled
				}
			};
		} catch (e) {
			this.errorMessage = e instanceof Error ? e.message : "Birdseye-Toggle fehlgeschlagen";
		}
	}
	playEventInTile(e) {
		this.playbackEventsByCamera = {
			...this.playbackEventsByCamera,
			[e.camera]: e
		}, this.selectedCamera = e.camera, this.timelineTimestamp = e.start_time, this.isLive = !1, this.syncPlayback = {
			...this.syncPlayback,
			mode: "clip",
			anchorTimestamp: e.start_time
		}, this.activeTab = "monitor";
	}
	returnToLive(e) {
		if (e && this.syncPlayback.mode !== "vod") {
			let t = { ...this.playbackEventsByCamera };
			if (delete t[e], this.playbackEventsByCamera = t, Object.keys(t).length === 0) {
				this.isLive = !0;
				let e = Math.floor(Date.now() / 1e3);
				this.syncPlayback = i8(this.syncPlayback, e, this.zoomMinutes), this.timelineTimestamp = e;
			}
			return;
		}
		let t = Math.floor(Date.now() / 1e3);
		this.playbackEventsByCamera = {}, this.isLive = !0, this.syncPlayback = i8(this.syncPlayback, t, this.zoomMinutes), this.timelineTimestamp = t, this.liveAnnouncement = "Zurück im Live-Modus";
	}
	handleCameraToggle(e) {
		if (!this.config) return;
		let { camera: t, feature: n, enabled: r } = e.detail;
		this.config = {
			...this.config,
			cameras: this.config.cameras.map((e) => e.name === t ? ox(e, n, r) : e)
		};
	}
	async handlePtzCommand(e) {
		let t = this.client;
		if (t) try {
			await t.sendPtzCommand({
				camera: e.detail.camera,
				action: e.detail.action,
				direction: e.detail.direction,
				preset: e.detail.preset
			});
		} catch (e) {
			this.errorMessage = e instanceof Error ? e.message : "PTZ-Befehl fehlgeschlagen";
		}
	}
	async handleRetainEvent(e) {
		let t = this.client;
		if (t) try {
			await t.setEventRetain(e.detail.eventId, e.detail.retain), this.events = this.events.map((t) => t.id === e.detail.eventId ? {
				...t,
				retain_indefinitely: e.detail.retain
			} : t);
		} catch (e) {
			this.errorMessage = e instanceof Error ? e.message : "Retain-Update fehlgeschlagen";
		}
	}
	async handleDeleteEvent(e) {
		let t = this.client;
		if (t) try {
			await t.deleteEvent(e.detail.eventId), this.events = this.events.filter((t) => t.id !== e.detail.eventId);
		} catch (e) {
			this.errorMessage = e instanceof Error ? e.message : "Löschen fehlgeschlagen";
		}
	}
	async handleMarkReviewed(e) {
		let t = this.client;
		if (t && e.length !== 0) try {
			await t.markReviewed(e, !0);
			let n = new Set(e);
			this.reviews = this.reviews.map((e) => n.has(e.id) ? {
				...e,
				has_been_reviewed: !0
			} : e);
		} catch (e) {
			this.errorMessage = e instanceof Error ? e.message : "Review-Status Update fehlgeschlagen";
		}
	}
	handleScrubPreview(e) {
		let t = e.detail.timestamp;
		this.syncPlayback = {
			...this.syncPlayback,
			scrubbing: !0,
			anchorTimestamp: t
		}, this.timelineTimestamp = t, this.liveAnnouncement = "";
	}
	handleTimelineSeek(e) {
		let t = e.detail.timestamp, n = Math.floor(Date.now() / 1e3), r = e8(this.vodTargetCameras, this.segmentsByCamera, t, this.focusedCamera ?? this.selectedCamera), i = r8(this.syncPlayback, t, n, r);
		this.syncPlayback = i, this.playbackEventsByCamera = {}, this.timelineTimestamp = i.anchorTimestamp, this.isLive = !1, this.liveAnnouncement = "";
	}
	handlePlaybackTimeUpdate(e) {
		if (this.syncPlayback.mode !== "vod" || this.syncPlayback.paused || e.detail.camera !== this.syncPlayback.leaderCamera) return;
		let t = Math.floor(Date.now() / 1e3);
		n8(e.detail.timestamp, t) ? this.returnToLive() : (this.syncPlayback = {
			...this.syncPlayback,
			anchorTimestamp: e.detail.timestamp
		}, this.timelineTimestamp = e.detail.timestamp);
	}
	handleTogglePause(e) {
		let t = e.detail?.paused ?? !this.syncPlayback.paused;
		if (this.syncPlayback.mode === "live") {
			let e = Math.floor(Date.now() / 1e3), n = Math.max(1, e - 5), r = e8(this.vodTargetCameras, this.segmentsByCamera, n, this.focusedCamera ?? this.selectedCamera), i = r8(this.syncPlayback, n, e, r);
			this.syncPlayback = {
				...i,
				paused: t
			}, this.playbackEventsByCamera = {}, this.timelineTimestamp = i.anchorTimestamp, this.isLive = !1;
		} else this.syncPlayback = {
			...this.syncPlayback,
			paused: t
		};
	}
	handleRateChange(e) {
		this.syncPlayback = {
			...this.syncPlayback,
			playbackRate: e.detail.playbackRate
		};
	}
	handleCouplingChange(e) {
		this.syncPlayback = {
			...this.syncPlayback,
			coupled: e.detail.coupled
		};
	}
	stepTimeline(e) {
		let t = Math.floor(Date.now() / 1e3), n = this.syncPlayback.mode === "live" ? t : this.syncPlayback.anchorTimestamp, r = Math.max(0, Math.min(t, n + e));
		n8(r, t) ? this.returnToLive() : this.handleTimelineSeek(new CustomEvent("fs-seek", { detail: {
			timestamp: r,
			immediate: !0
		} }));
	}
	toggleSelectedCameraMute() {
		let e = this.focusedCamera ?? this.selectedCamera ?? this.visibleGridCameras[0]?.name ?? null;
		if (!e) return;
		let t = Array.from(this.renderRoot.querySelectorAll("fs-camera-tile")).find((t) => t.camera?.name === e);
		if (t?.toggleMute) {
			let n = t.toggleMute();
			this.liveAnnouncement = n ? `${e} stummgeschaltet` : `${e} Ton aktiviert`;
		}
	}
	render() {
		let e = this.reviews.filter((e) => !e.has_been_reviewed), t = nx(this.stats?.storage), n = this.cameras.filter((e) => !e.enabled || e.camera_fps <= 0).length;
		return P`
      <div class="app-shell">
        <header class="topbar">
          <div class="brand">
            <button
              type="button"
              class="fs-btn fs-btn--subtle mobile-rail-toggle"
              aria-label="Kameras umschalten"
              aria-expanded=${this.railOpen ? "true" : "false"}
              @click=${() => {
			this.railOpen = !this.railOpen;
		}}
            >
              ☰ <span class="hide-sm">Kameras</span>
            </button>
            <span>FRIGATE<span class="hide-sm"> STATION</span></span>
          </div>

          <nav
            class="nav-tabs fs-segmented"
            role="toolbar"
            aria-label="Hauptnavigation"
            @keydown=${p8}
            @focusin=${m8}
          >
            <button
              type="button"
              class="fs-segmented__btn"
              aria-label="Monitor Center"
              tabindex="0"
              aria-pressed=${this.activeTab === "monitor" ? "true" : "false"}
              @click=${() => {
			this.activeTab = "monitor";
		}}
            >
              Monitor<span class="hide-sm"> Center</span>
            </button>
            <button
              type="button"
              class="fs-segmented__btn"
              tabindex="-1"
              aria-pressed=${this.activeTab === "events" ? "true" : "false"}
              @click=${() => {
			this.activeTab = "events";
		}}
            >
              Ereignisse &amp; Review (${e.length})
            </button>
            <button
              type="button"
              class="fs-segmented__btn"
              aria-label="System & KI"
              tabindex="-1"
              aria-pressed=${this.activeTab === "system" ? "true" : "false"}
              @click=${() => {
			this.activeTab = "system";
		}}
            >
              System<span class="hide-sm"> &amp; KI</span>
              ${t.level !== "ok" || n > 0 ? " (!)" : ""}
            </button>
          </nav>

          <div class="topbar-right">
            <span
              class="fs-pill ${this.config?.mqtt_connected && this.pushActive ? "fs-pill--live" : "fs-pill--detection"}"
              role="status"
            >
              ${this.config?.mqtt_connected && this.pushActive ? P`<span class="hide-sm">Push: </span>MQTT<span class="hide-sm"> Live</span>` : P`<span class="hide-sm">Fallback: </span>Poll<span class="hide-sm">ing (30s)</span>`}
            </span>
            <span class="fs-pill ${this.isLive ? "fs-pill--live" : "fs-pill--detection"}">
              <span class="fs-dot"></span>
              ${this.isLive ? "LIVE" : `PLAYBACK ${h8(this.timelineTimestamp)}`}
            </span>
            <button
              type="button"
              class="fs-btn fs-btn--subtle"
              aria-label="Aktualisieren"
              @click=${() => void this.loadAll()}
            >
              ↻ <span class="hide-sm">${this.loading ? "Lädt..." : "Aktualisieren"}</span>
            </button>
          </div>
        </header>

        ${this.frigateOnline ? F : P`
              <div class="content-page">
                <div class="fs-banner" role="alert">
                  <span>Frigate-Server derzeit nicht erreichbar (Offline) — warte auf Reconnect...</span>
                </div>
              </div>
            `}

        ${this.errorMessage ? P`
              <div class="content-page">
                <div class="fs-banner" role="alert">
                  <span>${this.errorMessage}</span>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    @click=${() => {
			this.errorMessage = null;
		}}
                  >
                    Ausblenden
                  </button>
                </div>
              </div>
            ` : F}

        ${this.activeTab === "monitor" ? this.renderMonitorWorkspace(e, t) : this.activeTab === "events" ? P`
                <main class="content-page">
                  <fs-event-explorer
                    .events=${this.events}
                    .reviews=${this.reviews}
                    .cameras=${this.cameras}
                    .labels=${this.config?.labels ?? []}
                    .zones=${this.config?.zones ?? []}
                    .isAdmin=${!!this.hass?.user?.is_admin}
                    .client=${this.client}
                    .semanticSearchEnabled=${!!this.config?.semantic_search?.enabled}
                    .diskPolicy=${this.effectiveDiskPolicy}
                    .retentionDays=${this.effectiveDiskPolicy.export_retention_days}
                    .initialTab=${this.eventsSubTab}
                    .exportVaultRefreshKey=${this.exportVaultRefreshKey}
                    @fs-play-in-monitor=${(e) => this.playEventInTile(e.detail.event)}
                    @fs-retain-event=${this.handleRetainEvent}
                    @fs-delete-event=${this.handleDeleteEvent}
                    @fs-mark-reviewed=${(e) => void this.handleMarkReviewed(e.detail.reviewIds)}
                  ></fs-event-explorer>
                </main>
              ` : P`
                <main class="content-page">
                  <fs-system-status
                    .stats=${this.stats}
                    .cameras=${this.cameras}
                    .version=${this.config?.version ?? "unknown"}
                    .operationMode=${this.config?.operation_mode ?? "ui_bridge"}
                  ></fs-system-status>
                </main>
              `}
        ${this.renderExportDialog()}
      </div>
    `;
	}
	get effectiveDiskPolicy() {
		let e = this.config?.disk_policy, t = e?.min_free_disk_percent ?? 5, n = e?.export_retention_days ?? 30;
		if (this.stats?.disk_policy) return this.stats.disk_policy;
		let r = nx(this.stats?.storage), i = r.criticalMount === null ? null : Math.max(0, Number((100 - r.maxUsedPercent).toFixed(1))), a = i === null || i < t;
		return {
			min_free_disk_percent: t,
			export_retention_days: n,
			min_free_percent_observed: i,
			critical_mount: r.criticalMount,
			exports_blocked: a
		};
	}
	async submitExportDialog(e) {
		e.preventDefault();
		let t = this.exportDialog;
		if (t && this.client && !t.submitting) {
			if (this.effectiveDiskPolicy.exports_blocked) this.exportDialog = {
				...t,
				error: "Export blockiert: Freier Speicher unter 5,0 % (Fail-Closed)."
			};
			else {
				this.exportDialog = {
					...t,
					submitting: !0,
					error: null
				};
				try {
					await this.client.createExport({
						camera: t.camera,
						start_time: t.startTs,
						end_time: t.endTs,
						source: t.source,
						name: t.name.trim() || void 0,
						chapters: t.chapters
					}), this.exportDialog = null, this.exportVaultRefreshKey += 1, this.eventsSubTab = "exports", this.activeTab = "events", this.liveAnnouncement = `Export für ${t.camera} gestartet.`, this.renderRoot.querySelector("fs-timeline-bar")?.clearExportSelection?.();
				} catch (e) {
					this.exportDialog = {
						...t,
						submitting: !1,
						error: e instanceof Error ? e.message : "Export fehlgeschlagen."
					};
				}
			}
		}
	}
	renderExportDialog() {
		let e = this.exportDialog;
		if (!e) return F;
		let t = this.effectiveDiskPolicy, n = Math.max(1, Math.round(e.endTs - e.startTs));
		return P`
      <dialog class="export-modal" open aria-label="Clip exportieren">
        <form class="export-form" @submit=${(e) => void this.submitExportDialog(e)}>
          <strong>Clip exportieren</strong>
          <div class="export-meta">
            <span>Kamera: <strong>${e.camera}</strong></span>
            <span>Zeitraum: ${h8(e.startTs)} – ${h8(e.endTs)} (${n} s)</span>
          </div>

          ${t.exports_blocked ? P`
                <div class="export-warning" role="alert">
                  Export blockiert durch Disk-Schutz-Policy:
                  ${t.min_free_percent_observed === null ? "Keine Speicher-Metrik verfügbar (Fail-Closed)" : `${t.min_free_percent_observed.toFixed(1)} % frei (< ${t.min_free_disk_percent.toFixed(1)} %)`}.
                </div>
              ` : F}

          ${e.error ? P`<div class="export-warning" role="alert">${e.error}</div>` : F}

          <label class="export-field">
            <span>Export-Name</span>
            <input
              type="text"
              maxlength="80"
              .value=${e.name}
              @input=${(e) => {
			this.exportDialog &&= {
				...this.exportDialog,
				name: e.target.value
			};
		}}
            />
          </label>

          <label class="export-field">
            <span>Quelle</span>
            <select
              .value=${e.source}
              @change=${(e) => {
			this.exportDialog &&= {
				...this.exportDialog,
				source: e.target.value
			};
		}}
            >
              <option value="recordings">Recordings (Vollauflösung)</option>
              <option value="preview">Preview</option>
            </select>
          </label>

          <label class="export-field">
            <span>Kapitel</span>
            <select
              .value=${e.chapters}
              @change=${(e) => {
			this.exportDialog &&= {
				...this.exportDialog,
				chapters: e.target.value
			};
		}}
            >
              <option value="recording_segments">Aufnahme-Segmente</option>
              <option value="review_items">Review-Ereignisse</option>
              <option value="none">Keine</option>
            </select>
          </label>

          <div class="export-dialog-actions">
            <button
              type="button"
              class="fs-btn"
              ?disabled=${e.submitting}
              @click=${() => {
			this.exportDialog = null;
		}}
            >
              Abbrechen
            </button>
            <button
              type="submit"
              class="fs-btn fs-btn--primary"
              ?disabled=${e.submitting || t.exports_blocked}
            >
              ${e.submitting ? "Starte Export…" : "Export starten"}
            </button>
          </div>
        </form>
      </dialog>
    `;
	}
	renderMonitorWorkspace(e, t) {
		let n = this.cameras.filter((e) => e.enabled && e.camera_fps > 0).length, r = this.focusedCamera || this.layoutMode === "1x1" ? "grid-1x1" : this.layoutMode === "1+3" ? "grid-1plus3" : "grid-2x2", i = this.drawerFilter === "alerts" ? this.events.filter((e) => e.label === "person") : this.events, a = this.selectedZoneFilter, o = a ? i.filter((e) => e.camera === a.camera && e.zones.includes(a.zone)) : i;
		return P`
      <div
        class="workspace ${this.drawerOpen ? "" : "workspace--no-drawer"}"
        @fs-ptz-command=${this.handlePtzCommand}
        @fs-camera-toggle=${this.handleCameraToggle}
        @fs-zone-select=${this.handleZoneSelect}
        @fs-focus-camera=${(e) => {
			this.focusedCamera = this.focusedCamera === e.detail.camera ? null : e.detail.camera, this.selectedCamera = e.detail.camera, this.loadSegmentsForVisibleCameras();
		}}
        @fs-playback-timeupdate=${this.handlePlaybackTimeUpdate}
        @fs-birdseye-mode=${(e) => void this.handleBirdseyeMode(e)}
        @fs-birdseye-toggle=${(e) => void this.handleBirdseyeToggle(e)}
        @fs-birdseye-refresh=${() => void this.loadBirdseyeStatus()}
        @fs-return-live=${(e) => this.returnToLive(e.detail?.camera)}
        @fs-open-recordings=${() => {
			this.activeTab = "events";
		}}
        @fs-open-diagnostics=${() => {
			this.activeTab = "system";
		}}
      >
        <aside
          class="rail ${this.railOpen ? "" : "rail--collapsed"}"
          aria-label="Kameraliste und Speicher"
        >
          <div class="section-title">
            <span>Kameras (${n}/${this.cameras.length})</span>
          </div>

          <input
            type="search"
            class="cam-search"
            aria-label="Kamera filtern"
            placeholder="Kamera suchen..."
            .value=${this.cameraSearch}
            @input=${(e) => {
			this.cameraSearch = e.target.value;
		}}
          />

          <div class="cam-list">
            ${this.filteredRailCameras.map((e) => {
			let t = e.enabled && e.camera_fps > 0;
			return P`
                <button
                  type="button"
                  class="fs-btn fs-btn--compact cam-item"
                  aria-pressed=${this.focusedCamera === e.name || !this.focusedCamera && this.selectedCamera === e.name ? "true" : "false"}
                  @click=${() => {
				this.selectedCamera = e.name, (this.layoutMode === "1x1" || this.focusedCamera) && (this.focusedCamera = e.name), this.loadSegmentsForVisibleCameras();
			}}
                >
                  <span>${t ? "●" : "○"} ${e.name}</span>
                  <span>${t ? `${e.camera_fps.toFixed(0)}fps` : "!"}</span>
                </button>
              `;
		})}
          </div>

          <div class="disk-box">
            <div class="section-title">
              <span>Speicher LXC</span>
              <span>${t.maxUsedPercent}%</span>
            </div>
            <div class="disk-meter" role="progressbar" aria-label="Speicherauslastung" aria-valuenow=${t.maxUsedPercent} aria-valuemin="0" aria-valuemax="100">
              <div
                class="disk-fill ${t.level === "critical" ? "disk-fill--critical" : t.level === "warning" ? "disk-fill--warning" : ""}"
                style=${`inline-size: ${Math.min(100, t.maxUsedPercent)}%`}
              ></div>
            </div>
            <span>${t.usedGiB} / ${t.totalGiB} GiB</span>
          </div>
        </aside>

        <main class="stage">
          ${t.level === "ok" ? F : P`
                <div
                  class="fs-banner ${t.level === "warning" ? "fs-banner--warning" : ""}"
                  role="alert"
                >
                  <span>
                    ⚠ Speicherwarnung: ${t.maxUsedPercent}% belegt
                    (${t.usedGiB} / ${t.totalGiB} GiB)
                  </span>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    @click=${() => {
			this.activeTab = "system";
		}}
                  >
                    System-Diagnose
                  </button>
                </div>
              `}

          <div class="stage-toolbar">
            <div
              class="toolbar-group"
              role="toolbar"
              aria-label="Grid Layout"
              @keydown=${p8}
              @focusin=${m8}
            >
              ${this.focusedCamera ? P`
                    <button
                      type="button"
                      class="fs-btn fs-btn--compact fs-btn--primary"
                      tabindex="0"
                      @click=${() => {
			this.focusedCamera = null;
		}}
                    >
                      ← Zurück zum Grid
                    </button>
                  ` : F}
              ${[
			"1x1",
			"2x2",
			"1+3",
			"birdseye"
		].map((e, t) => P`
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    tabindex=${!this.focusedCamera && t === 0 ? "0" : "-1"}
                    aria-pressed=${!this.focusedCamera && this.layoutMode === e ? "true" : "false"}
                    aria-keyshortcuts=${e === "birdseye" ? "b" : F}
                    @click=${() => this.setLayoutMode(e)}
                  >
                    ${e === "birdseye" ? "Birdseye" : e}
                  </button>
                `)}
            </div>

            <div class="toolbar-group">
              ${this.layoutMode === "birdseye" && this.syncPlayback.mode === "vod" ? P`
                    <span class="fs-pill fs-pill--vod" role="status">
                      VOD-Wiedergabe (Birdseye pausiert)
                    </span>
                  ` : F}
              <button
                type="button"
                class="fs-btn fs-btn--compact"
                aria-pressed=${this.drawerOpen ? "true" : "false"}
                @click=${() => {
			this.drawerOpen = !this.drawerOpen;
		}}
              >
                Ereignis-Leiste (${o.length})
              </button>
            </div>
          </div>

          ${this.layoutMode === "birdseye" && !this.focusedCamera && this.syncPlayback.mode === "live" ? P`
                <fs-birdseye-view
                  .hass=${this.hass}
                  .birdseyeStatus=${this.birdseyeStatus}
                  .birdseyeConfig=${this.config?.birdseye ?? null}
                  .cameras=${this.cameras}
                  .events=${this.events}
                  .go2rtcStreams=${this.config?.go2rtc_streams ?? []}
                  .isAdmin=${!!this.hass?.user?.is_admin}
                ></fs-birdseye-view>
              ` : P`
                <div class=${r}>
                  ${this.visibleGridCameras.map((e) => {
			let t = this.syncPlayback.mode === "vod" && (this.syncPlayback.coupled || e.name === (this.focusedCamera ?? this.selectedCamera ?? this.visibleGridCameras[0]?.name)), n = this.playbackEventsByCamera[e.name] ? "clip" : t ? "vod" : "live", r = _b(this.segmentsByCamera[e.name], this.syncPlayback.anchorTimestamp);
			return P`
                      <fs-camera-tile
                        .hass=${this.hass}
                        .camera=${e}
                        .go2rtcStreams=${this.config?.go2rtc_streams ?? []}
                        .focused=${this.focusedCamera === e.name}
                        .playbackEvent=${this.playbackEventsByCamera[e.name] ?? null}
                        .playbackMode=${n}
                        .vodTimestamp=${this.syncPlayback.anchorTimestamp}
                        .vodPaused=${this.syncPlayback.paused}
                        .vodPlaybackRate=${this.syncPlayback.playbackRate}
                        .vodSeekSeq=${this.syncPlayback.seekSeq}
                        .isSyncLeader=${this.syncPlayback.leaderCamera === e.name}
                        .hasRecordingAtTimestamp=${r}
                        .selectedZone=${this.selectedZoneFilter?.camera === e.name ? this.selectedZoneFilter.zone : null}
                        .highlightedZones=${this.highlightedZonesByCamera[e.name] ?? []}
                        .aiBadges=${this.aiBadgesByCamera[e.name] ?? []}
                        .liveState=${this.liveCameraStatus[e.name] ?? null}
                      ></fs-camera-tile>
                    `;
		})}
                </div>
              `}

          <fs-timeline-bar
            .segments=${this.segments}
            .segmentsByCamera=${this.segmentsByCamera}
            .cameras=${this.visibleGridCameras.map((e) => e.name)}
            .events=${this.events}
            .currentTimestamp=${this.syncPlayback.anchorTimestamp}
            .windowStart=${this.syncPlayback.windowStart}
            .windowEnd=${this.syncPlayback.windowEnd}
            .isLive=${this.isLive}
            .paused=${this.syncPlayback.paused}
            .playbackRate=${this.syncPlayback.playbackRate}
            .coupled=${this.syncPlayback.coupled}
            .zoomMinutes=${this.zoomMinutes}
            .cameraName=${this.focusedCamera ?? this.selectedCamera ?? ""}
            .exportsBlocked=${this.effectiveDiskPolicy.exports_blocked}
            .diskPolicyMessage=${this.effectiveDiskPolicy.exports_blocked ? `Export blockiert: Speicher unter ${this.effectiveDiskPolicy.min_free_disk_percent.toFixed(1)} % frei` : ""}
            @fs-scrub-preview=${this.handleScrubPreview}
            @fs-seek=${this.handleTimelineSeek}
            @fs-return-live=${() => this.returnToLive()}
            @fs-toggle-pause=${this.handleTogglePause}
            @fs-rate-change=${this.handleRateChange}
            @fs-coupling-change=${this.handleCouplingChange}
            @fs-export-range-request=${this.handleExportRangeRequest}
            @fs-zoom-change=${(e) => {
			if (this.zoomMinutes = e.detail.zoomMinutes, this.syncPlayback.mode === "live") {
				let e = Math.floor(Date.now() / 1e3), t = lb[this.zoomMinutes] ?? 3600;
				this.syncPlayback = {
					...this.syncPlayback,
					windowStart: Math.max(0, e - t),
					windowEnd: e
				};
			}
			this.loadSegmentsForVisibleCameras();
		}}
          ></fs-timeline-bar>
          <span class="sr-only" aria-live="polite">${this.liveAnnouncement}</span>
        </main>

        ${this.drawerOpen ? P`
              <aside class="drawer" aria-label="Live Alarme und Ereignisse">
                <div class="section-title">
                  <span>Live Ereignisse</span>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    aria-label="Ereignis-Leiste schließen"
                    @click=${() => {
			this.drawerOpen = !1;
		}}
                  >
                    ✕
                  </button>
                </div>

                <div class="toolbar-group">
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    aria-pressed=${this.drawerFilter === "all" ? "true" : "false"}
                    @click=${() => {
			this.drawerFilter = "all";
		}}
                  >
                    Alle
                  </button>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    aria-pressed=${this.drawerFilter === "alerts" ? "true" : "false"}
                    @click=${() => {
			this.drawerFilter = "alerts";
		}}
                  >
                    Alerts
                  </button>
                  ${a ? P`
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact fs-btn--primary"
                          aria-label="Zonenfilter zurücksetzen"
                          @click=${() => {
			this.selectedZoneFilter = null;
		}}
                        >
                          Zone: ${a.zone} ✕
                        </button>
                      ` : F}
                </div>

                <div class="drawer-list">
                  ${o.slice(0, 12).map((e) => {
			let t = L(e.thumbnail_url) ?? L(e.snapshot_url), n = ex(e.top_score || e.score);
			return P`
                      <article class="drawer-item">
                        <div class="drawer-item-row">
                          ${t ? P`
                                <img
                                  class="drawer-thumb"
                                  src=${t}
                                  alt=${`${e.label} ${e.camera}`}
                                />
                              ` : F}
                          <div class="drawer-meta">
                            <strong>${e.camera} · ${h8(e.start_time)}</strong>
                            <span>
                              ${e.sub_label ?? e.label}
                              ${n ? ` (${n})` : ""}
                            </span>
                            ${e.sub_label ? P`<span class="fs-pill fs-pill--audio">${e.sub_label}</span>` : F}
                            ${e.zones.length > 0 ? P`<span class="fs-pill fs-pill--detection">📍 ${e.zones.join(" → ")}</span>` : F}
                          </div>
                        </div>
                        <div class="drawer-actions">
                          <button
                            type="button"
                            class="fs-btn fs-btn--compact fs-btn--primary"
                            @click=${() => this.playEventInTile(e)}
                          >
                            ▶ Im Player
                          </button>
                          <button
                            type="button"
                            class="fs-btn fs-btn--compact"
                            @click=${() => {
				this.activeTab = "events";
			}}
                          >
                            Details
                          </button>
                        </div>
                      </article>
                    `;
		})}
                </div>

                ${e.length > 0 ? P`
                      <button
                        type="button"
                        class="fs-btn fs-btn--primary"
                        @click=${() => void this.handleMarkReviewed(e.map((e) => e.id))}
                      >
                        ✓ Alle ${e.length} als geprüft markieren
                      </button>
                    ` : F}
              </aside>
            ` : F}
      </div>
    `;
	}
};
customElements.get("frigate-station-panel") || customElements.define("frigate-station-panel", f7);
// src/components/fs-bottom-sheet.ts
var p7 = 64, m7 = {
	events: "Ereignisse",
	toggles: "Quick-Toggles",
	ptz: "PTZ-Steuerung"
}, h7 = class extends I {
	static {
		this.properties = {
			open: {
				type: Boolean,
				reflect: !0
			},
			activeTab: { type: String },
			camera: { type: Object },
			events: { type: Array },
			isAdmin: { type: Boolean },
			showPtz: { type: Boolean },
			showQuickToggles: { type: Boolean },
			onToggleFeature: { attribute: !1 },
			dragOffsetY: {
				type: Number,
				state: !0
			}
		};
	}
	constructor() {
		super(), this.pointerStartY = null, this.keydownHandler = (e) => {
			this.open && e.key === "Escape" && (e.preventDefault(), this.requestClose());
		}, this.open = !1, this.activeTab = "events", this.camera = null, this.events = [], this.isAdmin = !1, this.showPtz = !0, this.showQuickToggles = !0, this.onToggleFeature = void 0, this.dragOffsetY = 0;
	}
	connectedCallback() {
		super.connectedCallback(), typeof document < "u" && document.addEventListener("keydown", this.keydownHandler);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), typeof document < "u" && document.removeEventListener("keydown", this.keydownHandler);
	}
	requestClose() {
		this.dragOffsetY = 0, this.pointerStartY = null, this.dispatchEvent(new CustomEvent("fs-bottom-sheet-close", {
			bubbles: !0,
			composed: !0
		}));
	}
	selectTab(e) {
		this.activeTab = e, this.dispatchEvent(new CustomEvent("fs-bottom-sheet-tab-change", {
			detail: { tab: e },
			bubbles: !0,
			composed: !0
		}));
	}
	emitPtz(e, t, n) {
		this.camera && this.dispatchEvent(new CustomEvent("fs-ptz-command", {
			detail: {
				camera: this.camera.name,
				action: e,
				direction: t,
				preset: n
			},
			bubbles: !0,
			composed: !0
		}));
	}
	handleHandlePointerDown(e) {
		this.pointerStartY = e.clientY, this.dragOffsetY = 0;
	}
	handleHandlePointerMove(e) {
		if (this.pointerStartY === null) return;
		let t = e.clientY - this.pointerStartY;
		this.dragOffsetY = t > 0 ? t : 0;
	}
	handleHandlePointerUp(e) {
		if (this.pointerStartY === null) return;
		let t = e.clientY - this.pointerStartY;
		this.pointerStartY = null, this.dragOffsetY = 0, t >= p7 && this.requestClose();
	}
	static {
		this.styles = [f8, o`
      :host {
        display: contents;
      }

      .backdrop {
        position: fixed;
        inset: 0;
        z-index: 1200;
        background: rgba(2, 6, 23, 0.78);
        display: flex;
        align-items: flex-end;
        justify-content: center;
      }

      .sheet {
        inline-size: 100%;
        max-inline-size: 640px;
        max-block-size: 82dvh;
        display: flex;
        flex-direction: column;
        border-start-start-radius: var(--fs-radius-lg);
        border-start-end-radius: var(--fs-radius-lg);
        border: 1px solid var(--fs-glass-border);
        border-block-end: none;
        background: var(--fs-bg-surface);
        color: var(--fs-text-primary);
        box-shadow: 0 -12px 32px rgba(0, 0, 0, 0.65);
        overflow: hidden;
      }

      .sheet-handle-zone {
        display: flex;
        align-items: center;
        justify-content: center;
        min-block-size: 36px;
        padding: 10px 0 4px;
        cursor: grab;
        touch-action: none;
      }

      .sheet-handle {
        inline-size: 44px;
        block-size: 5px;
        border-radius: 999px;
        background: rgba(203, 213, 225, 0.55);
      }

      .sheet-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 4px 14px 10px;
        border-block-end: 1px solid var(--fs-border-subtle);
      }

      .sheet-title {
        font-size: 0.96rem;
        font-weight: 700;
      }

      .tab-bar {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
        gap: 8px;
        padding: 10px 14px;
        border-block-end: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-elevated);
      }

      .sheet-body {
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 12px 14px 18px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .fs-btn {
        min-inline-size: 48px;
        min-block-size: 48px;
      }

      .event-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px;
        border-radius: var(--fs-radius-sm);
        background: var(--fs-bg-elevated);
        border: 1px solid var(--fs-border-subtle);
      }

      .event-info {
        display: flex;
        align-items: center;
        gap: 10px;
        min-inline-size: 0;
        font-size: 0.84rem;
      }

      .event-thumb {
        inline-size: 64px;
        block-size: 40px;
        border-radius: 6px;
        object-fit: cover;
        flex-shrink: 0;
      }

      .ptz-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(48px, 72px));
        justify-content: center;
        gap: 8px;
      }

      .ptz-zoom-row,
      .ptz-presets {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px;
      }

      .empty-hint {
        color: var(--fs-text-muted);
        font-size: 0.88rem;
        margin: 0;
      }
    `];
	}
	renderEventsTab() {
		return this.events.length === 0 ? P`<p class="empty-hint">Keine aktuellen Ereignisse vorhanden.</p>` : P`
      ${this.events.map((e) => {
			let t = L(e.thumbnail_url), n = ex(e.top_score || e.score);
			return P`
          <div class="event-row">
            <div class="event-info">
              ${t ? P`<img class="event-thumb" src=${t} alt=${e.label} />` : F}
              <div>
                <strong>${e.sub_label ?? e.label}</strong>
                ${n ? ` (${n})` : ""}
                <div>${g8(e.start_time)}</div>
              </div>
            </div>
            <button
              type="button"
              class="fs-btn fs-btn--primary"
              aria-label="Clip abspielen"
              @click=${() => {
				this.dispatchEvent(new CustomEvent("fs-select-event", {
					detail: { event: e },
					bubbles: !0,
					composed: !0
				}));
			}}
            >
              ▶ Clip
            </button>
          </div>
        `;
		})}
    `;
	}
	renderTogglesTab() {
		return this.camera ? P`
      <fs-quick-toggles
        .camera=${this.camera}
        .isAdmin=${this.isAdmin}
        .onToggle=${this.onToggleFeature}
      ></fs-quick-toggles>
    ` : P`<p class="empty-hint">Keine Kamera ausgewählt.</p>`;
	}
	renderPtzTab() {
		let e = this.camera?.ptz;
		return !this.camera || !e || !e.pan_tilt && !e.zoom && (e.presets?.length ?? 0) === 0 ? P`<p class="empty-hint">PTZ wird von dieser Kamera nicht unterstützt.</p>` : P`
      <div class="ptz-grid" role="group" aria-label="PTZ Steuerkreuz">
        <span></span>
        <button
          type="button"
          class="fs-btn"
          aria-label="PTZ Hoch"
          @click=${() => this.emitPtz("move", "up")}
        >
          ▲
        </button>
        <span></span>
        <button
          type="button"
          class="fs-btn"
          aria-label="PTZ Links"
          @click=${() => this.emitPtz("move", "left")}
        >
          ◀
        </button>
        <button
          type="button"
          class="fs-btn fs-btn--danger"
          aria-label="PTZ Stop"
          @click=${() => this.emitPtz("stop")}
        >
          ■
        </button>
        <button
          type="button"
          class="fs-btn"
          aria-label="PTZ Rechts"
          @click=${() => this.emitPtz("move", "right")}
        >
          ▶
        </button>
        <span></span>
        <button
          type="button"
          class="fs-btn"
          aria-label="PTZ Runter"
          @click=${() => this.emitPtz("move", "down")}
        >
          ▼
        </button>
        <span></span>
      </div>

      ${e.zoom ? P`
            <div class="ptz-zoom-row">
              <button
                type="button"
                class="fs-btn"
                @click=${() => this.emitPtz("zoom", "in")}
              >
                Zoom +
              </button>
              <button
                type="button"
                class="fs-btn"
                @click=${() => this.emitPtz("zoom", "out")}
              >
                Zoom −
              </button>
            </div>
          ` : F}

      ${(e.presets?.length ?? 0) > 0 ? P`
            <div class="ptz-presets">
              ${e.presets.map((e) => P`
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    @click=${() => this.emitPtz("preset", void 0, e)}
                  >
                    ${e}
                  </button>
                `)}
            </div>
          ` : F}
    `;
	}
	render() {
		if (!this.open) return F;
		let e = this.dragOffsetY > 0 ? `transform: translateY(${this.dragOffsetY}px);` : "";
		return P`
      <div
        class="backdrop"
        @click=${(e) => {
			e.target === e.currentTarget && this.requestClose();
		}}
      >
        <div
          class="sheet"
          role="dialog"
          aria-modal="true"
          aria-label=${m7[this.activeTab]}
          style=${e}
        >
          <div
            class="sheet-handle-zone"
            @pointerdown=${this.handleHandlePointerDown}
            @pointermove=${this.handleHandlePointerMove}
            @pointerup=${this.handleHandlePointerUp}
          >
            <div class="sheet-handle"></div>
          </div>

          <div class="sheet-header">
            <span class="sheet-title">
              ${this.camera?.name ?? "Kamera"} · ${m7[this.activeTab]}
            </span>
            <button
              type="button"
              class="fs-btn"
              aria-label="Bottom-Sheet schließen"
              @click=${() => this.requestClose()}
            >
              ✕
            </button>
          </div>

          <div class="tab-bar" role="tablist" aria-label="Kamera-Aktionen">
            <button
              type="button"
              role="tab"
              class="fs-btn"
              aria-selected=${this.activeTab === "events" ? "true" : "false"}
              @click=${() => this.selectTab("events")}
            >
              Events (${this.events.length})
            </button>

            ${this.showQuickToggles ? P`
                  <button
                    type="button"
                    role="tab"
                    class="fs-btn"
                    aria-selected=${this.activeTab === "toggles" ? "true" : "false"}
                    @click=${() => this.selectTab("toggles")}
                  >
                    Quick-Toggles
                  </button>
                ` : F}

            ${this.showPtz ? P`
                  <button
                    type="button"
                    role="tab"
                    class="fs-btn"
                    aria-selected=${this.activeTab === "ptz" ? "true" : "false"}
                    @click=${() => this.selectTab("ptz")}
                  >
                    PTZ
                  </button>
                ` : F}
          </div>

          <div class="sheet-body">
            ${this.activeTab === "events" ? this.renderEventsTab() : this.activeTab === "toggles" ? this.renderTogglesTab() : this.renderPtzTab()}
          </div>
        </div>
      </div>
    `;
	}
};
customElements.get("fs-bottom-sheet") || customElements.define("fs-bottom-sheet", h7);
// src/cards/fs-camera-card.ts
var g7 = class extends I {
	static {
		this.properties = {
			hass: { type: Object },
			config: {
				type: Object,
				state: !0
			},
			camera: {
				type: Object,
				state: !0
			},
			go2rtcStreams: {
				type: Array,
				state: !0
			},
			events: {
				type: Array,
				state: !0
			},
			playbackEvent: {
				type: Object,
				state: !0
			},
			recordingsDrawerOpen: {
				type: Boolean,
				state: !0
			},
			bottomSheetOpen: {
				type: Boolean,
				state: !0
			},
			bottomSheetTab: {
				type: String,
				state: !0
			},
			loading: {
				type: Boolean,
				state: !0
			},
			errorMessage: {
				type: String,
				state: !0
			}
		};
	}
	constructor() {
		super(), this.loadedForCamera = null, this.inFlightCamera = null, this.lastSheetTrigger = null, this.handleSheetToggleFeature = async (e, t) => {
			this.hass && this.camera && (await new mt(this.hass).toggleCameraFeature(this.camera.name, e, t), this.camera = ox(this.camera, e, t));
		}, this.config = {}, this.camera = null, this.go2rtcStreams = [], this.events = [], this.playbackEvent = null, this.recordingsDrawerOpen = !1, this.bottomSheetOpen = !1, this.bottomSheetTab = "events", this.loading = !1, this.errorMessage = null;
	}
	static getStubConfig() {
		return {
			type: "custom:frigate-station-camera-card",
			camera: "cam_front",
			show_ptz: !0,
			show_zones: !0,
			show_quick_toggles: !0,
			compact_mobile: !0
		};
	}
	static getConfigElement() {
		return document.createElement("frigate-station-camera-card-editor");
	}
	setConfig(e) {
		if (!e || !e.camera) throw Error("Bitte eine Kamera ('camera') konfigurieren.");
		this.config = { ...e }, this.loadedForCamera = null, this.hass && this.loadCardData();
	}
	getCardSize() {
		return this.recordingsDrawerOpen ? 7 : 5;
	}
	static {
		this.styles = [f8, o`
      :host {
        display: block;
      }

      ha-card,
      .card-wrap {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px;
        border-radius: var(--fs-radius-md);
        background: var(--ha-card-background, var(--fs-bg-surface));
        border: 1px solid var(--fs-border-subtle);
      }

      .card-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-weight: 700;
        font-size: 0.96rem;
      }

      .inline-drawer {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px;
        border-radius: var(--fs-radius-sm);
        background: var(--fs-bg-elevated);
        border: 1px solid var(--fs-border-subtle);
      }

      .drawer-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 0.84rem;
        font-weight: 700;
      }

      .recording-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px;
        border-radius: var(--fs-radius-sm);
        background: var(--fs-bg-surface);
        border: 1px solid var(--fs-border-subtle);
      }

      .recording-info {
        display: flex;
        align-items: center;
        gap: 8px;
        min-inline-size: 0;
        font-size: 0.82rem;
      }

      .recording-thumb {
        inline-size: 64px;
        block-size: 40px;
        border-radius: 6px;
        object-fit: cover;
        flex-shrink: 0;
      }

      .mobile-action-bar {
        display: none;
      }

      @media (max-width: 600px), (max-width: 820px) and (orientation: portrait) {
        .mobile-action-bar {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(92px, 1fr));
          gap: 8px;
        }

        .mobile-action-bar .fs-btn,
        .card-header .fs-btn {
          min-inline-size: 48px;
          min-block-size: 48px;
        }

        .inline-drawer {
          display: none;
        }
      }
    `];
	}
	updated(e) {
		(e.has("hass") || e.has("config")) && this.hass && this.config.camera && this.loadedForCamera !== this.config.camera && this.inFlightCamera !== this.config.camera && this.loadCardData();
	}
	async loadCardData() {
		if (!this.hass || !this.config.camera) return;
		let e = this.config.camera;
		if (this.inFlightCamera === e) return;
		this.inFlightCamera = e, this.loading = !0;
		let t = new mt(this.hass);
		try {
			let [n, r] = await Promise.all([t.getConfig(), t.listEvents({
				cameras: [e],
				limit: this.config.limit ?? 8
			})]);
			this.camera = n.cameras.find((t) => t.name === e) ?? null, this.go2rtcStreams = n.go2rtc_streams ?? [], this.events = r, this.loadedForCamera = e, this.errorMessage = this.camera ? null : `Kamera '${e}' nicht gefunden.`;
		} catch (e) {
			this.loadedForCamera = null, this.errorMessage = e instanceof Error ? e.message : "Kamera konnte nicht geladen werden.";
		} finally {
			this.inFlightCamera === e && (this.inFlightCamera = null, this.loading = !1);
		}
	}
	async handlePtz(e) {
		this.hass && await new mt(this.hass).sendPtzCommand({
			camera: e.detail.camera,
			action: e.detail.action,
			direction: e.detail.direction,
			preset: e.detail.preset
		});
	}
	openBottomSheet(e, t) {
		this.lastSheetTrigger = t ?? null, this.bottomSheetTab = e, this.bottomSheetOpen = !0;
	}
	closeBottomSheet() {
		this.bottomSheetOpen = !1;
		let e = this.lastSheetTrigger;
		this.lastSheetTrigger = null, e && typeof e.focus == "function" && queueMicrotask(() => e.focus());
	}
	isMobilePortraitViewport() {
		return typeof window > "u" ? !1 : window.innerWidth <= 600 || window.innerWidth <= 820 && window.innerHeight > window.innerWidth;
	}
	render() {
		let e = this.config.title ?? `Frigate Station: ${this.config.camera ?? ""}`, t = this.config.show_ptz !== !1, n = this.config.show_quick_toggles !== !1, r = this.config.compact_mobile !== !1, i = !!this.hass?.user?.is_admin;
		return P`
      <div class="card-wrap">
        <div class="card-header">
          <span>${e}</span>
          <a class="fs-btn fs-btn--compact" href="/frigate-station">
            Monitor ↗
          </a>
        </div>

        ${this.errorMessage ? P`
              <div class="fs-banner" role="alert">
                <span>${this.errorMessage}</span>
                <button
                  type="button"
                  class="fs-btn fs-btn--compact"
                  data-testid="card-retry"
                  @click=${() => void this.loadCardData()}
                >
                  Erneut versuchen
                </button>
              </div>
            ` : F}

        ${this.loading && !this.camera && !this.errorMessage ? P`<div role="status" data-testid="card-loading">Kamera wird geladen…</div>` : F}

        ${this.camera ? P`
              <fs-camera-tile
                .hass=${this.hass}
                .camera=${this.camera}
                .go2rtcStreams=${this.go2rtcStreams}
                .playbackEvent=${this.playbackEvent}
                @fs-ptz-command=${this.handlePtz}
                @fs-camera-toggle=${(e) => {
			this.camera && this.camera.name === e.detail.camera && (this.camera = ox(this.camera, e.detail.feature, e.detail.enabled));
		}}
                @fs-return-live=${() => {
			this.playbackEvent = null;
		}}
                @fs-open-recordings=${() => {
			r && this.isMobilePortraitViewport() ? this.openBottomSheet("events") : this.recordingsDrawerOpen = !this.recordingsDrawerOpen;
		}}
              ></fs-camera-tile>

              ${r ? P`
                    <div
                      class="mobile-action-bar"
                      role="toolbar"
                      aria-label="Mobile Kamera-Aktionen"
                    >
                      <button
                        type="button"
                        class="fs-btn"
                        data-testid="mobile-sheet-events"
                        @click=${(e) => this.openBottomSheet("events", e.currentTarget)}
                      >
                        Events (${this.events.length})
                      </button>
                      ${n ? P`
                            <button
                              type="button"
                              class="fs-btn"
                              data-testid="mobile-sheet-toggles"
                              @click=${(e) => this.openBottomSheet("toggles", e.currentTarget)}
                            >
                              Toggles
                            </button>
                          ` : F}
                      ${t ? P`
                            <button
                              type="button"
                              class="fs-btn"
                              data-testid="mobile-sheet-ptz"
                              @click=${(e) => this.openBottomSheet("ptz", e.currentTarget)}
                            >
                              PTZ
                            </button>
                          ` : F}
                    </div>
                  ` : F}
            ` : F}

        ${this.recordingsDrawerOpen ? P`
              <section class="inline-drawer" aria-label="Inline Aufnahmen und Ereignisse">
                <div class="drawer-head">
                  <span>Direkt-Aufnahmen (${this.events.length})</span>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    @click=${() => {
			this.recordingsDrawerOpen = !1;
		}}
                  >
                    ✕
                  </button>
                </div>

                ${this.events.length === 0 ? P`<span>Keine aktuellen Aufnahmen vorhanden.</span>` : this.events.map((e) => {
			let t = L(e.thumbnail_url), n = ex(e.top_score || e.score);
			return P`
                        <div class="recording-row">
                          <div class="recording-info">
                            ${t ? P`
                                  <img
                                    class="recording-thumb"
                                    src=${t}
                                    alt=${e.label}
                                  />
                                ` : F}
                            <div>
                              <strong>${e.sub_label ?? e.label}</strong>
                              ${n ? ` (${n})` : ""}
                              <div>${g8(e.start_time)}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            class="fs-btn fs-btn--compact fs-btn--primary"
                            @click=${() => {
				this.playbackEvent = e;
			}}
                          >
                            ▶ Clip
                          </button>
                        </div>
                      `;
		})}
              </section>
            ` : F}

        <fs-bottom-sheet
          .open=${this.bottomSheetOpen}
          .activeTab=${this.bottomSheetTab}
          .camera=${this.camera}
          .events=${this.events}
          .isAdmin=${i}
          .showPtz=${t}
          .showQuickToggles=${n}
          .onToggleFeature=${this.handleSheetToggleFeature}
          @fs-bottom-sheet-close=${() => this.closeBottomSheet()}
          @fs-bottom-sheet-tab-change=${(e) => {
			this.bottomSheetTab = e.detail.tab;
		}}
          @fs-select-event=${(e) => {
			this.playbackEvent = e.detail.event, this.closeBottomSheet();
		}}
          @fs-ptz-command=${this.handlePtz}
        ></fs-bottom-sheet>
      </div>
    `;
	}
};
customElements.get("frigate-station-camera-card") || customElements.define("frigate-station-camera-card", g7);
// src/cards/fs-card-editor-base.ts
var _7 = class extends I {
	static {
		this.properties = {
			hass: { attribute: !1 },
			config: { state: !0 },
			cameras: { state: !0 },
			labels: { state: !0 }
		};
	}
	constructor() {
		super(), this.optionsLoaded = !1, this.config = {}, this.cameras = [], this.labels = [];
	}
	setConfig(e) {
		this.config = { ...e };
	}
	updated(e) {
		e.has("hass") && this.hass && !this.optionsLoaded && this.loadEditorOptions();
	}
	async loadEditorOptions() {
		if (this.hass) {
			this.optionsLoaded = !0;
			try {
				let e = await new mt(this.hass).getConfig();
				this.cameras = e.cameras ?? [], this.labels = e.labels ?? [];
			} catch {}
		}
	}
	updateConfig(e) {
		let t = {
			...this.config,
			...e
		};
		for (let e of Object.keys(t)) (t[e] === void 0 || t[e] === "") && delete t[e];
		this.config = t, this.dispatchEvent(new CustomEvent("config-changed", {
			detail: { config: t },
			bubbles: !0,
			composed: !0
		}));
	}
	renderTextField(e, t, n, r = "") {
		return P`
      <label class="field-row">
        <span class="field-label">${t}</span>
        <input
          type="text"
          class="field-input"
          name=${e}
          .value=${n ?? ""}
          placeholder=${r}
          @input=${(t) => {
			let n = t.target;
			this.updateConfig({ [e]: n.value });
		}}
        />
      </label>
    `;
	}
	renderNumberField(e, t, n, r, i, a) {
		return P`
      <label class="field-row">
        <span class="field-label">${t}</span>
        <input
          type="number"
          class="field-input"
          name=${e}
          min=${String(r)}
          max=${String(i)}
          .value=${String(n ?? a)}
          @change=${(t) => {
			let n = t.target, o = Number(n.value), s = Number.isFinite(o) ? Math.min(i, Math.max(r, Math.round(o))) : a;
			this.updateConfig({ [e]: s });
		}}
        />
      </label>
    `;
	}
	renderSelectField(e, t, n, r) {
		let i = n ?? "";
		return P`
      <label class="field-row">
        <span class="field-label">${t}</span>
        <select
          class="field-select"
          name=${e}
          .value=${i}
          @change=${(t) => {
			let n = t.target;
			this.updateConfig({ [e]: n.value });
		}}
        >
          ${r.map((e) => P`
              <option value=${e.value} ?selected=${e.value === i}>
                ${e.label}
              </option>
            `)}
        </select>
      </label>
    `;
	}
	renderSwitchField(e, t, n) {
		return P`
      <label class="switch-row">
        <span class="field-label">${t}</span>
        <input
          type="checkbox"
          class="switch-input"
          name=${e}
          .checked=${n}
          @change=${(t) => {
			let n = t.target;
			this.updateConfig({ [e]: n.checked });
		}}
        />
      </label>
    `;
	}
	static {
		this.styles = [f8, o`
      :host {
        display: block;
        background: var(--fs-bg-canvas);
        color: var(--fs-text-primary);
        padding: 12px;
        border-radius: var(--fs-radius-md);
      }

      .editor-form {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 4px 0;
      }

      .field-row {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .field-label {
        font-size: 0.84rem;
        font-weight: 600;
        color: var(--fs-text-secondary);
      }

      .field-input,
      .field-select {
        min-block-size: 48px;
        padding: 8px 12px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-glass-border);
        background: var(--fs-bg-elevated);
        color: var(--fs-text-primary);
        font-size: 0.9rem;
      }

      .field-input:focus-visible,
      .field-select:focus-visible,
      .switch-input:focus-visible {
        outline: var(--fs-focus-ring);
        outline-offset: 2px;
      }

      .switch-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        min-block-size: 48px;
        padding: 6px 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-elevated);
        cursor: pointer;
      }

      .switch-input {
        inline-size: 24px;
        block-size: 24px;
        accent-color: #34d399;
        cursor: pointer;
      }
    `];
	}
}, e9 = class extends _7 {
	buildCameraOptions() {
		let e = new Set(this.cameras.map((e) => e.name));
		return this.config.camera && e.add(this.config.camera), e.size === 0 ? [{
			value: "",
			label: "Kamera wählen…"
		}] : [...e].map((e) => ({
			value: e,
			label: e
		}));
	}
	render() {
		return P`
      <div class="editor-form">
        ${this.renderSelectField("camera", "Kamera", this.config.camera, this.buildCameraOptions())}
        ${this.renderTextField("title", "Kartentitel (optional)", this.config.title, "Frigate Station: Kamera")}
        ${this.renderNumberField("limit", "Anzahl Aufnahmen / Events", this.config.limit, 1, 50, 8)}
        ${this.renderSwitchField("show_ptz", "PTZ-Steuerung anzeigen", this.config.show_ptz !== !1)}
        ${this.renderSwitchField("show_zones", "Zonen-Overlay anzeigen", this.config.show_zones !== !1)}
        ${this.renderSwitchField("show_quick_toggles", "Quick-Toggles anzeigen", this.config.show_quick_toggles !== !1)}
        ${this.renderSwitchField("compact_mobile", "Mobile Bottom-Sheet (Hochformat)", this.config.compact_mobile !== !1)}
      </div>
    `;
	}
};
customElements.get("frigate-station-camera-card-editor") || customElements.define("frigate-station-camera-card-editor", e9);
// src/cards/fs-events-card.ts
var t9 = class extends I {
	static {
		this.properties = {
			hass: { type: Object },
			config: {
				type: Object,
				state: !0
			},
			events: {
				type: Array,
				state: !0
			},
			activeClipEvent: {
				type: Object,
				state: !0
			},
			loading: {
				type: Boolean,
				state: !0
			},
			errorMessage: {
				type: String,
				state: !0
			}
		};
	}
	constructor() {
		super(), this.loaded = !1, this.inFlight = !1, this.config = {}, this.events = [], this.activeClipEvent = null, this.loading = !1, this.errorMessage = null;
	}
	static getStubConfig() {
		return {
			type: "custom:frigate-station-events-card",
			title: "Letzte Frigate-Ereignisse",
			limit: 6,
			only_with_clip: !1
		};
	}
	static getConfigElement() {
		return document.createElement("frigate-station-events-card-editor");
	}
	setConfig(e) {
		this.config = { ...e }, this.loaded = !1, this.hass && this.loadEvents();
	}
	getCardSize() {
		return 4;
	}
	static {
		this.styles = [f8, o`
      :host {
        display: block;
      }

      .card-wrap {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px;
        border-radius: var(--fs-radius-md);
        background: var(--ha-card-background, var(--fs-bg-surface));
        border: 1px solid var(--fs-border-subtle);
      }

      .card-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-weight: 700;
      }

      .event-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 8px 10px;
        border-radius: var(--fs-radius-sm);
        background: var(--fs-bg-elevated);
        border: 1px solid var(--fs-border-subtle);
      }

      .event-main {
        display: flex;
        align-items: center;
        gap: 10px;
        min-inline-size: 0;
        font-size: 0.84rem;
      }

      .thumb {
        inline-size: 64px;
        block-size: 40px;
        border-radius: 6px;
        object-fit: cover;
        flex-shrink: 0;
      }

      .row-actions {
        display: flex;
        gap: 6px;
        flex-shrink: 0;
      }

      dialog.clip-dialog {
        max-inline-size: min(820px, 92dvw);
        inline-size: 100%;
        padding: 16px;
        border-radius: var(--fs-radius-lg);
        border: 1px solid var(--fs-glass-border);
        background: var(--fs-bg-surface);
        color: var(--fs-text-primary);
      }

      dialog.clip-dialog::backdrop {
        background: rgba(2, 6, 23, 0.82);
      }

      .dialog-video {
        display: block;
        inline-size: 100%;
        aspect-ratio: 16 / 9;
        border-radius: var(--fs-radius-sm);
        background: #000;
        margin-block-start: 10px;
      }

      @media (max-width: 600px), (max-width: 820px) and (orientation: portrait) {
        .event-row {
          flex-direction: column;
          align-items: stretch;
        }

        .row-actions {
          justify-content: flex-end;
        }

        .fs-btn {
          min-inline-size: 48px;
          min-block-size: 48px;
        }

        dialog.clip-dialog {
          max-inline-size: 100dvw;
          margin-block-end: 0;
          border-end-start-radius: 0;
          border-end-end-radius: 0;
        }
      }
    `];
	}
	updated(e) {
		(e.has("hass") || e.has("config")) && this.hass && !this.loaded && !this.inFlight && this.loadEvents();
	}
	async loadEvents() {
		if (!this.hass || this.inFlight) return;
		this.inFlight = !0, this.loading = !0;
		let e = new mt(this.hass);
		try {
			this.events = await e.listEvents({
				cameras: this.config.camera ? [this.config.camera] : void 0,
				labels: this.config.label ? [this.config.label] : void 0,
				has_clip: this.config.only_with_clip ? !0 : void 0,
				limit: this.config.limit ?? 6
			}), this.loaded = !0, this.errorMessage = null;
		} catch (e) {
			this.loaded = !1, this.errorMessage = e instanceof Error ? e.message : "Ereignisse konnten nicht geladen werden.";
		} finally {
			this.inFlight = !1, this.loading = !1;
		}
	}
	async openClip(e) {
		this.activeClipEvent = e, await this.updateComplete;
		let t = this.renderRoot.querySelector("dialog.clip-dialog");
		t && (typeof t.showModal == "function" ? t.open || t.showModal() : t.setAttribute("open", ""));
	}
	closeClip() {
		let e = this.renderRoot.querySelector("dialog.clip-dialog");
		e && (typeof e.close == "function" && e.open ? e.close() : e.removeAttribute("open")), this.activeClipEvent = null;
	}
	render() {
		let e = this.config.title ?? "Letzte Ereignisse", t = L(this.activeClipEvent?.clip_url), n = L(this.activeClipEvent?.snapshot_url) ?? L(this.activeClipEvent?.thumbnail_url);
		return P`
      <div class="card-wrap">
        <div class="card-header">
          <span>${e}</span>
          <a class="fs-btn fs-btn--compact" href="/frigate-station">
            Monitor ↗
          </a>
        </div>

        ${this.errorMessage ? P`
              <div class="fs-banner" role="alert">
                <span>${this.errorMessage}</span>
                <button
                  type="button"
                  class="fs-btn fs-btn--compact"
                  data-testid="card-retry"
                  @click=${() => void this.loadEvents()}
                >
                  Erneut versuchen
                </button>
              </div>
            ` : F}

        ${this.loading && this.events.length === 0 && !this.errorMessage ? P`<div role="status" data-testid="card-loading">Ereignisse werden geladen…</div>` : F}

        ${this.events.map((e) => {
			let t = L(e.thumbnail_url), n = ex(e.top_score || e.score);
			return P`
            <div class="event-row">
              <div class="event-main">
                ${t ? P`<img class="thumb" src=${t} alt=${e.label} />` : F}
                <div>
                  <strong>${e.camera}</strong> · ${e.sub_label ?? e.label}
                  ${n ? ` (${n})` : ""}
                  <div>${g8(e.start_time)}</div>
                </div>
              </div>
              <div class="row-actions">
                <button
                  type="button"
                  class="fs-btn fs-btn--compact fs-btn--primary"
                  @click=${() => void this.openClip(e)}
                >
                  ▶
                </button>
              </div>
            </div>
          `;
		})}

        <dialog
          class="clip-dialog"
          aria-label="Clip Wiedergabe"
          @click=${(e) => {
			e.target === e.currentTarget && this.closeClip();
		}}
        >
          ${this.activeClipEvent ? P`
                <div class="card-header">
                  <span>
                    ${this.activeClipEvent.camera} ·
                    ${this.activeClipEvent.sub_label ?? this.activeClipEvent.label}
                  </span>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    @click=${() => this.closeClip()}
                  >
                    ✕
                  </button>
                </div>
                ${t ? P`<video class="dialog-video" controls autoplay playsinline src=${t}></video>` : n ? P`<img class="dialog-video" src=${n} alt=${this.activeClipEvent.camera} />` : F}
              ` : F}
        </dialog>
      </div>
    `;
	}
};
customElements.get("frigate-station-events-card") || customElements.define("frigate-station-events-card", t9);
// src/cards/fs-events-card-editor.ts
var n9 = class extends _7 {
	buildCameraOptions() {
		let e = new Set(this.cameras.map((e) => e.name));
		return this.config.camera && e.add(this.config.camera), [{
			value: "",
			label: "Alle Kameras"
		}, ...[...e].map((e) => ({
			value: e,
			label: e
		}))];
	}
	buildLabelOptions() {
		let e = new Set(this.labels);
		return this.config.label && e.add(this.config.label), [{
			value: "",
			label: "Alle Labels"
		}, ...[...e].map((e) => ({
			value: e,
			label: e
		}))];
	}
	render() {
		return P`
      <div class="editor-form">
        ${this.renderTextField("title", "Kartentitel", this.config.title, "Letzte Frigate-Ereignisse")}
        ${this.renderSelectField("camera", "Kamera-Filter", this.config.camera ?? "", this.buildCameraOptions())}
        ${this.renderSelectField("label", "Objekt-Label", this.config.label ?? "", this.buildLabelOptions())}
        ${this.renderNumberField("limit", "Maximale Ereignisse", this.config.limit, 1, 50, 6)}
        ${this.renderSwitchField("only_with_clip", "Nur Ereignisse mit Video-Clip", this.config.only_with_clip === !0)}
      </div>
    `;
	}
};
customElements.get("frigate-station-events-card-editor") || customElements.define("frigate-station-events-card-editor", n9);
// src/cards/fs-status-card.ts
function r9(e, t) {
	let n = nx(e?.storage), r = e?.disk_policy, i = r?.min_free_disk_percent ?? 5, a = r?.export_retention_days ?? 30, o = Math.round((100 - n.maxUsedPercent) * 10) / 10, s = r?.exports_blocked ?? (n.totalGiB > 0 && o < i), c = t.filter((e) => !e.enabled || e.camera_fps <= 0), l = Math.max(0, t.length - c.length), u = Object.entries(e?.detectors ?? {}).map(([e, t]) => {
		let n = typeof t?.inference_speed == "number" && Number.isFinite(t.inference_speed) ? t.inference_speed : null, r = n === null ? "ok" : n >= 50 ? "critical" : n >= 25 ? "warning" : "ok";
		return {
			name: e,
			inferenceMs: n,
			pid: typeof t?.pid == "number" ? t.pid : null,
			level: r
		};
	});
	return {
		storage: n,
		minFreePct: i,
		retentionDays: a,
		freePct: o,
		exportsBlocked: s,
		offlineCameras: c,
		onlineCount: l,
		totalCameras: t.length,
		detectors: u
	};
}
var i9 = class extends I {
	static {
		this.properties = {
			hass: { type: Object },
			config: {
				type: Object,
				state: !0
			},
			stats: {
				type: Object,
				state: !0
			},
			cameras: {
				type: Array,
				state: !0
			},
			version: {
				type: String,
				state: !0
			},
			operationMode: {
				type: String,
				state: !0
			},
			loading: {
				type: Boolean,
				state: !0
			},
			errorMessage: {
				type: String,
				state: !0
			}
		};
	}
	constructor() {
		super(), this.loaded = !1, this.inFlight = !1, this.refreshTimer = null, this.visibilityHandler = () => {
			typeof document < "u" && document.visibilityState === "hidden" ? this.stopPolling() : (this.startPolling(), this.hass && this.loadStatus());
		}, this.config = {}, this.stats = null, this.cameras = [], this.version = "unknown", this.operationMode = "ui_bridge", this.loading = !1, this.errorMessage = null;
	}
	static getStubConfig() {
		return {
			type: "custom:frigate-station-status-card",
			title: "Frigate Station Status",
			show_detectors: !0,
			show_offline_cameras: !0,
			show_camera_table: !1,
			refresh_interval: 30
		};
	}
	static getConfigElement() {
		return document.createElement("frigate-station-status-card-editor");
	}
	setConfig(e) {
		let t = e?.refresh_interval, n = typeof t == "number" && Number.isFinite(t) ? t <= 0 ? 0 : Math.min(300, Math.max(10, Math.round(t))) : 30;
		this.config = {
			...e,
			refresh_interval: n
		}, this.loaded = !1, this.stopPolling(), this.isConnected && this.startPolling(), this.hass && this.loadStatus();
	}
	getCardSize() {
		return this.config.show_camera_table ? 6 : 4;
	}
	connectedCallback() {
		super.connectedCallback(), typeof document < "u" && document.addEventListener("visibilitychange", this.visibilityHandler), this.startPolling();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.stopPolling(), typeof document < "u" && document.removeEventListener("visibilitychange", this.visibilityHandler);
	}
	updated(e) {
		(e.has("hass") || e.has("config")) && this.hass && !this.loaded && !this.inFlight && this.loadStatus();
	}
	startPolling() {
		this.stopPolling();
		let e = this.config.refresh_interval ?? 30;
		e <= 0 || (typeof document > "u" || document.visibilityState !== "hidden") && (this.refreshTimer = setInterval(() => {
			this.hass && this.loadStatus();
		}, e * 1e3));
	}
	stopPolling() {
		this.refreshTimer !== null && (clearInterval(this.refreshTimer), this.refreshTimer = null);
	}
	async loadStatus() {
		if (!this.hass || this.inFlight) return;
		this.inFlight = !0, this.loading = !0;
		let e = new mt(this.hass);
		try {
			let [t, n] = await Promise.all([e.getConfig(), e.getSystemStats()]);
			this.cameras = t.cameras ?? [], this.version = t.version ?? n.version ?? "unknown", this.operationMode = t.operation_mode ?? "ui_bridge", this.stats = n, this.loaded = !0, this.errorMessage = null;
		} catch (e) {
			this.loaded = !1, this.errorMessage = e instanceof Error ? e.message : "Systemstatus konnte nicht geladen werden.";
		} finally {
			this.inFlight = !1, this.loading = !1;
		}
	}
	static {
		this.styles = [f8, o`
      :host {
        display: block;
      }

      .card-wrap {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 12px;
        border-radius: var(--fs-radius-md);
        background: var(--ha-card-background, var(--fs-bg-surface));
        border: 1px solid var(--fs-border-subtle);
      }

      .card-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-weight: 700;
        font-size: 0.96rem;
      }

      .header-actions {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 10px;
      }

      .kpi-card {
        padding: 12px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-elevated);
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .kpi-card--warning {
        border-color: #fbbf24;
      }

      .kpi-card--critical {
        border-color: #f87171;
      }

      .kpi-label {
        font-size: 0.74rem;
        color: var(--fs-text-muted);
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      .kpi-value {
        font-size: 1.2rem;
        font-weight: 700;
        color: var(--fs-text-primary);
      }

      .kpi-sub {
        font-size: 0.78rem;
        color: var(--fs-text-secondary);
      }

      .table-wrap {
        overflow-x: auto;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-elevated);
      }

      table {
        inline-size: 100%;
        border-collapse: collapse;
        font-size: 0.82rem;
      }

      th,
      td {
        padding: 8px 10px;
        text-align: start;
        border-block-end: 1px solid var(--fs-border-subtle);
      }

      th {
        color: var(--fs-text-muted);
        font-size: 0.72rem;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      @media (max-width: 600px), (max-width: 820px) and (orientation: portrait) {
        .kpi-grid {
          grid-template-columns: 1fr;
        }

        .card-header {
          flex-wrap: wrap;
        }

        .fs-btn {
          min-inline-size: 48px;
          min-block-size: 48px;
        }
      }
    `];
	}
	render() {
		let e = this.config.title ?? "Frigate Station Status", t = this.config.show_detectors !== !1, n = this.config.show_offline_cameras !== !1, r = this.config.show_camera_table === !0, i = r9(this.stats, this.cameras);
		return P`
      <div class="card-wrap">
        <div class="card-header">
          <span>${e}</span>
          <div class="header-actions">
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              aria-label="Status aktualisieren"
              @click=${() => void this.loadStatus()}
            >
              ↻
            </button>
            <a class="fs-btn fs-btn--compact" href="/frigate-station">
              Monitor ↗
            </a>
          </div>
        </div>

        ${this.errorMessage ? P`
              <div class="fs-banner" role="alert">
                <span>${this.errorMessage}</span>
                <button
                  type="button"
                  class="fs-btn fs-btn--compact"
                  data-testid="card-retry"
                  @click=${() => void this.loadStatus()}
                >
                  Erneut versuchen
                </button>
              </div>
            ` : F}

        ${this.loading && !this.stats && !this.errorMessage ? P`<div role="status" data-testid="card-loading">Systemstatus wird geladen…</div>` : F}

        ${i.storage.level !== "ok" || i.exportsBlocked ? P`
              <div
                class="fs-banner ${i.storage.level === "warning" && !i.exportsBlocked ? "fs-banner--warning" : ""}"
                role="alert"
                data-testid="storage-alert"
              >
                <span>
                  ⚠ Massenspeicher (${i.storage.criticalMount ?? "Frigate"}):
                  ${i.storage.maxUsedPercent}% belegt
                  (${i.storage.usedGiB} / ${i.storage.totalGiB} GiB)
                  ${i.exportsBlocked ? ` — Export-Schutz aktiv (< ${i.minFreePct}% frei)` : ""}
                </span>
                <span>Retention: max. ${i.retentionDays}d</span>
              </div>
            ` : F}

        ${n && i.offlineCameras.length > 0 ? P`
              <div
                class="fs-banner fs-banner--warning"
                role="status"
                data-testid="offline-cameras-alert"
              >
                <span>
                  ⚠ ${i.offlineCameras.length} Kamera(s) offline:
                  ${i.offlineCameras.map((e) => e.name).join(", ")}
                </span>
              </div>
            ` : F}

        <div class="kpi-grid">
          <div
            class="kpi-card ${i.exportsBlocked || i.storage.level === "critical" ? "kpi-card--critical" : i.storage.level === "warning" ? "kpi-card--warning" : ""}"
          >
            <span class="kpi-label">Frigate Speicher</span>
            <span class="kpi-value">${i.storage.maxUsedPercent}%</span>
            <span class="kpi-sub">
              ${i.storage.usedGiB} / ${i.storage.totalGiB} GiB · Min.
              ${i.minFreePct}% frei · ${i.retentionDays}d
            </span>
          </div>

          <div
            class="kpi-card ${i.offlineCameras.length > 0 ? "kpi-card--warning" : ""}"
          >
            <span class="kpi-label">Kameras Online</span>
            <span class="kpi-value">
              ${i.onlineCount} / ${i.totalCameras}
            </span>
            <span class="kpi-sub">
              Laufzeit: ${tx(this.stats?.service_uptime)} · ${this.version}
            </span>
          </div>

          ${t ? i.detectors.map((e) => P`
                  <div
                    class="kpi-card ${e.level === "critical" ? "kpi-card--critical" : e.level === "warning" ? "kpi-card--warning" : ""}"
                    data-testid="detector-kpi"
                  >
                    <span class="kpi-label">Detektor · ${e.name}</span>
                    <span class="kpi-value">
                      ${e.inferenceMs === null ? "--" : `${e.inferenceMs.toFixed(1)} ms`}
                    </span>
                    <span class="kpi-sub">
                      PID: ${e.pid ?? "--"} · Modus: ${this.operationMode}
                    </span>
                  </div>
                `) : F}
        </div>

        ${r && this.cameras.length > 0 ? P`
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Kamera</th>
                      <th>Status</th>
                      <th>FPS</th>
                      <th>Detect</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${this.cameras.map((e) => {
			let t = e.enabled && e.camera_fps > 0;
			return P`
                        <tr>
                          <td><strong>${e.name}</strong></td>
                          <td>
                            <span
                              class="fs-pill ${t ? "fs-pill--live" : "fs-pill--offline"}"
                            >
                              <span class="fs-dot"></span>
                              ${t ? "Online" : "Offline"}
                            </span>
                          </td>
                          <td>${e.camera_fps.toFixed(1)}</td>
                          <td>${e.detection_fps.toFixed(1)}</td>
                        </tr>
                      `;
		})}
                  </tbody>
                </table>
              </div>
            ` : F}
      </div>
    `;
	}
};
customElements.get("frigate-station-status-card") || customElements.define("frigate-station-status-card", i9);
// src/cards/fs-status-card-editor.ts
var a9 = class extends _7 {
	render() {
		return P`
      <div class="editor-form">
        ${this.renderTextField("title", "Kartentitel", this.config.title, "Frigate Station Status")}
        ${this.renderNumberField("refresh_interval", "Aktualisierungsintervall (Sekunden, 0 = aus)", this.config.refresh_interval, 0, 300, 30)}
        ${this.renderSwitchField("show_detectors", "Coral TPU / Detektoren anzeigen", this.config.show_detectors !== !1)}
        ${this.renderSwitchField("show_offline_cameras", "Offline-Kamera-Warnung anzeigen", this.config.show_offline_cameras !== !1)}
        ${this.renderSwitchField("show_camera_table", "Kompakte Kamera-Tabelle anzeigen", this.config.show_camera_table === !0)}
      </div>
    `;
	}
};
// src/index.ts
if (customElements.get("frigate-station-status-card-editor") || customElements.define("frigate-station-status-card-editor", a9), typeof window < "u") {
	window.customCards = window.customCards ?? [];
	for (let e of [
		{
			type: "frigate-station-camera-card",
			name: "Frigate Station Camera Card",
			description: "Kontrastreiche Kamera-Karte mit PTZ-Steuerung und direktem Aufnahme-Drawer.",
			preview: !0
		},
		{
			type: "frigate-station-events-card",
			name: "Frigate Station Events Card",
			description: "Kompakte Ereignisliste mit 1-Klick Inline-Clip-Player ohne Media-Browser.",
			preview: !0
		},
		{
			type: "frigate-station-status-card",
			name: "Frigate Station Status Card",
			description: "Frigate Speicher & Disk-Policy, Detektor-Latenz und Offline-Kamera-Status.",
			preview: !0
		}
	]) window.customCards.some((t) => t.type === e.type) || window.customCards.push(e);
}
export { d8 as AdaptivePlayerController, u8 as AdaptivePlayerEngine, g7 as FrigateStationCameraCard, e9 as FrigateStationCameraCardEditor, mt as FrigateStationClient, t9 as FrigateStationEventsCard, n9 as FrigateStationEventsCardEditor, f7 as FrigateStationPanel, i9 as FrigateStationStatusCard, a9 as FrigateStationStatusCardEditor, gx as FsBirdseyeView, h7 as FsBottomSheet, px as FsCameraTile, p5 as FsEventExplorer, s5 as FsExportVault, sx as FsQuickToggles, m5 as FsSystemStatus, i5 as FsTimelineBar, ux as FsZoneOverlay, s8 as TwoWayAudioSession, r9 as deriveStatusSummary, L as isSafeMediaUrl, ft as isSafeWsProxyUrl, pt as parseTokenExpiryMs };

/**
 * Tiny element builder. Text always goes in through textContent, so content
 * from data files can never inject markup.
 *
 *   el('a', { className: 'btn', attrs: { href: '#x' }, on: { click: fn } }, 'Label', iconNode)
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * @param {string} tag
 * @param {object} [props]
 * @param {string} [props.className]
 * @param {string} [props.text]          textContent
 * @param {object} [props.attrs]         attributes; null/false values are skipped, true sets ""
 * @param {object} [props.data]          data-* attributes
 * @param {object} [props.style]         CSS properties, custom properties allowed
 * @param {object} [props.on]            event listeners
 * @param {...(Node|string|null|false|Array)} children
 */
export function el(tag, props = {}, ...children) {
    return build(document.createElement(tag), props, children);
}

/** Same as el(), in the SVG namespace. */
export function svgEl(tag, props = {}, ...children) {
    return build(document.createElementNS(SVG_NS, tag), props, children);
}

function build(node, { className, text, attrs, data, style, on } = {}, children) {
    if (className) node.setAttribute('class', className);
    if (text !== undefined) node.textContent = text;
    if (attrs) {
        for (const [name, value] of Object.entries(attrs)) {
            if (value === null || value === undefined || value === false) continue;
            node.setAttribute(name, value === true ? '' : String(value));
        }
    }
    if (data) Object.assign(node.dataset, data);
    if (style) {
        for (const [name, value] of Object.entries(style)) node.style.setProperty(name, value);
    }
    if (on) {
        for (const [type, handler] of Object.entries(on)) node.addEventListener(type, handler);
    }
    append(node, children);
    return node;
}

function append(node, children) {
    for (const child of children.flat(Infinity)) {
        if (child === null || child === undefined || child === false) continue;
        node.append(child instanceof Node ? child : String(child));
    }
}

(function () {
  'use strict';

  const CART_KEY = 'sp_cart_v1';

  class Cart {
    constructor() {
      this.items = new Map();
      this._load();
    }

    _load() {
      try {
        const raw = sessionStorage.getItem(CART_KEY);
        if (!raw) return;
        const entries = JSON.parse(raw);
        if (Array.isArray(entries)) {
          for (const [id, item] of entries) {
            if (item && typeof item.qty === 'number') this.items.set(id, item);
          }
        }
      } catch (e) { console.warn('[cart] load failed', e); }
    }

    _save() {
      try {
        sessionStorage.setItem(CART_KEY, JSON.stringify([...this.items]));
      } catch (e) { console.warn('[cart] save failed', e); }
    }

    add(productId, name, qty = 1) {
      const item = this.items.get(productId);
      if (item) item.qty += qty;
      else this.items.set(productId, { name, qty });
      this._save();
    }

    remove(productId) {
      this.items.delete(productId);
      this._save();
    }

    setQty(productId, qty) {
      const item = this.items.get(productId);
      if (!item) return;
      qty <= 0 ? this.remove(productId) : (item.qty = qty);
      this._save();
    }

    count() {
      let n = 0;
      for (const item of this.items.values()) n += item.qty;
      return n;
    }

    clear() {
      this.items.clear();
      this._save();
    }
  }

  window.cart = new Cart();
  window.cartImages = new Map();

  function init() {
    const style = document.createElement('style');
    style.id = 'sp-styles';
    style.textContent = `
      #sp-overlay {
        position: fixed; inset: 0;
        background: rgba(0,0,0,.4);
        opacity: 0; pointer-events: none;
        transition: opacity .3s;
        z-index: 2147483646;
      }
      #sp-overlay.open { opacity: 1; pointer-events: auto; }

      #sp-panel {
        position: fixed; top: 0; right: 0;
        width: 400px; max-width: 100vw; height: 100vh;
        background: #fff;
        box-shadow: -4px 0 20px rgba(0, 0, 0, 0.15);
        transform: translateX(100%);
        transition: transform .3s ease;
        z-index: 2147483647;
        display: flex; flex-direction: column;
        overflow: hidden;
        box-sizing: border-box;
      }
      #sp-panel.open { transform: translateX(0); }

      #sp-panel .sp-head {
        flex: 0 0 auto;
        padding: 14px 20px;
        background: #fff;
        color: #000;
        border-bottom: 1px solid #eee;
        display: flex; flex-wrap: nowrap; align-items: center;
        gap: 10px;
        box-sizing: border-box;
      }
      #sp-panel .sp-head h2 {
        margin: 0; padding: 0; border: 0;
        font-size: 18px; line-height: 1.2;
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        text-align: left;
      }
      #sp-panel .sp-head button {
        appearance: none; -webkit-appearance: none;
        display: inline-flex;
        align-items: center; justify-content: center;
        width: 32px; height: 32px;
        min-width: 32px; max-width: 32px;
        flex: 0 0 32px;
        margin: 0 0 0 auto;
        padding: 0; border: 0; outline: 0;
        background: none;
        color: #000;
        font: 400 24px/1 system-ui, sans-serif;
        box-sizing: border-box;
        cursor: pointer;
        line-height: 1;
        text-transform: none;
        letter-spacing: normal;
      }

      #sp-body {
        flex: 1 1 auto;
        overflow-y: auto;
        padding: 8px 20px;
      }
      .sp-item {
        display: flex; gap: 12px; align-items: center;
        padding: 12px 0; border-bottom: 1px solid #eee;
      }
      .sp-item-img {
        width: 56px; height: 56px; object-fit: cover;
        background: #f5f5f5; flex: 0 0 56px;
      }
      .sp-item-name { flex: 1; font-size: 14px; }
      .sp-item-qty  { font-size: 13px; color: #666; }
      .sp-empty {
        text-align: center; color: #888;
        padding: 40px 0; font-size: 14px;
      }

      #sp-panel .sp-foot {
        flex: 0 0 auto;
        padding: 16px 20px;
        border-top: 1px solid #eee;
        background: #fff;
        display: flex; gap: 10px;
      }
      #sp-panel .sp-btn-primary {
        flex: 1 1 auto;
        width: 100%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: #000; color: #fff;
        border: 0;
        padding: 18px 24px;
        border-radius: 0;
        font-size: 16px;
        font-weight: 700;
        letter-spacing: .5px;
        text-transform: uppercase;
        text-decoration: none;
        cursor: pointer;
        white-space: nowrap;
        transition: background .2s;
        -webkit-tap-highlight-color: transparent;
        box-sizing: border-box;
      }
      #sp-panel .sp-btn-primary:hover  { background: #333; }
      #sp-panel .sp-btn-primary:active { transform: scale(.98); }
    `;
    document.head.appendChild(style);

    const wrap = document.createElement('div');
    wrap.id = 'sp-wrap';
    wrap.innerHTML = `
      <div id="sp-overlay"></div>
      <div id="sp-panel">
        <div class="sp-head">
          <h2 id="sp-title">CART</h2>
          <button id="sp-close" type="button">×</button>
        </div>
        <div id="sp-body"></div>
        <div class="sp-foot">
          <a id="sp-checkout" href="/Buscket.html" class="sp-btn-primary">
            ADD CART
          </a>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);

    const panel    = document.getElementById('sp-panel');
    const overlay  = document.getElementById('sp-overlay');
    const titleEl  = document.getElementById('sp-title');
    const body     = document.getElementById('sp-body');
    const closeBtn = document.getElementById('sp-close');

    function render() {
      if (!window.cart.items.size) {
        body.innerHTML = '<div class="sp-empty">CART IS EMPTY</div>';
        return;
      }
      body.innerHTML = '';
      for (const [id, item] of window.cart.items) {
        const img = window.cartImages.get(id) || '';
        const row = document.createElement('div');
        row.className = 'sp-item';
        row.innerHTML = `
          ${img ? `<img class="sp-item-img" src="${img}" alt="">` : ''}
          <div class="sp-item-name">${item.name}</div>
          <div class="sp-item-qty">× ${item.qty}</div>
        `;
        body.appendChild(row);
      }
    }

    function openPanel(title) {
      if (title) titleEl.textContent = title;
      render();
      panel.classList.add('open');
      overlay.classList.add('open');
    }

    function closePanel() {
      panel.classList.remove('open');
      overlay.classList.remove('open');
    }

    document.addEventListener('click', function (e) {
      const a = e.target.closest('a[href]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!/(^|\/)Cart\.html/i.test(href)) return;
      if (/^https?:\/\//i.test(href) && !href.startsWith(location.origin)) return;
      e.preventDefault();
      openPanel('Корзина');
    });

    closeBtn.onclick = closePanel;
    overlay.onclick  = closePanel;

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closePanel();
    });

    window.openCartPanel = openPanel;
    window.renderCart    = render;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
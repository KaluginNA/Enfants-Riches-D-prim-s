document.querySelector('.AddToCart-div button').addEventListener('click', () => {
            const id    = 'PNT-001';
            const name  = document.querySelector('.opisanie h2').textContent.trim();
            const image = document.querySelector('.picture-div img').getAttribute('src');

            window.cart.add(id, name, 1);
            window.cartImages.set(id, image);
            window.openCartPanel('Корзина');
        });
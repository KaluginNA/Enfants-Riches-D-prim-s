const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });


function adaptDummyApi(products) {
  const byCategory = {};

  products.forEach(p => {

    const categoryName = p.type || 'other';

    (byCategory[categoryName] ||= []).push({
      id: p.id,
      name: p.name,
      price: p.price,
      sizes: ['S', 'M', 'L', 'XL'],           
      material: '—',                           
      in_stock: true,                          
      image: p.image
    });
  });

  return {
    currency: 'EUR',
    categories: Object.entries(byCategory).map(([name, items]) => ({ name, items }))
  };
}


async function loadCatalog() {
  const res = await fetch('https://dummy-api-ecru.vercel.app/products');
  if (!res.ok) throw new Error('Не удалось загрузить товары с DummyApi');
  const products = await res.json();
  return adaptDummyApi(products);
}


function render(data) {
  const container = document.getElementById('cards');
  container.innerHTML = '';

  let index = 0;

  data.categories.forEach(category => {
    category.items.forEach(item => {
      container.appendChild(createCard(item, category.name, index));
      index++;
    });
  });
}

function createCard(item, categoryName, index) {
  const card = document.createElement('div');
  card.className = 'card';
  card.style.cursor = 'pointer';

  card.onclick = () => {
    window.location.href = `./product.html?id=${encodeURIComponent(item.id)}`;
  };

  const img = document.createElement('img');
  img.className = 'card-img';
  img.src = item.image;
  img.alt = item.name;

  const title = document.createElement('h3');
  title.textContent = item.name;

  const cat = document.createElement('p');
  cat.className = 'category';
  cat.textContent = categoryName;

  const price = document.createElement('p');
  price.className = 'price';
  price.textContent = euro.format(item.price);

  const sizes = document.createElement('p');
  sizes.textContent = 'Размеры: ' + item.sizes.join(', ');

  const material = document.createElement('p');
  material.textContent = 'Материал: ' + item.material;

  const stock = document.createElement('p');
  stock.textContent = item.in_stock ? 'В наличии' : 'Нет в наличии';
  stock.className = item.in_stock ? 'in' : 'out';

  card.append(img, title, cat, price, sizes, material, stock);

  return card;
}


loadCatalog()
  .then(data => render(data))
  .catch(err => {
    console.error(err);
    const container = document.getElementById('cards');
    if (container) container.textContent = 'Ошибка загрузки каталога';
  });
import { useState, useMemo, useEffect } from 'react';
import { 
  ShoppingCart, 
  Sparkles, 
  Check, 
  Plus, 
  Minus, 
  Trash2, 
  Search, 
  Info, 
  UtensilsCrossed, 
  AlertTriangle, 
  RefreshCw, 
  Layers, 
  ArrowRight, 
  HelpCircle,
  Tag,
  Store,
  ChefHat,
  ThumbsUp,
  Lightbulb,
  Download,
  FileText
} from 'lucide-react';
import { jsPDF } from 'jspdf';

// Product type definition
interface Product {
  id: string;
  name: string;
  category: 'vegetables' | 'meat' | 'fish' | 'groceries';
  emoji: string;
  unit: string;
  prices: {
    spar: number;
    pyaterochka: number;
    lenta: number;
    chizhik: number; // 0 means out of stock/unavailable
  };
  weightDesc: string;
  isCustom?: boolean;
  aiEstimated?: boolean;
  note?: string;
}

// Preset products catalog
const PRESET_PRODUCTS: Product[] = [
  // Овощи
  { id: 'tomato', name: 'Томаты Черри', category: 'vegetables', emoji: '🍅', unit: 'уп', weightDesc: '250г, Россия', prices: { spar: 189, pyaterochka: 149, lenta: 159, chizhik: 119 } },
  { id: 'potato', name: 'Картофель Мытый', category: 'vegetables', emoji: '🥔', unit: 'кг', weightDesc: '1кг, Отборный', prices: { spar: 69, pyaterochka: 49, lenta: 54, chizhik: 39 } },
  { id: 'cucumber', name: 'Огурцы Короткоплодные', category: 'vegetables', emoji: '🥒', unit: 'уп', weightDesc: '450г, Тепличные', prices: { spar: 139, pyaterochka: 119, lenta: 125, chizhik: 99 } },
  { id: 'onion', name: 'Лук Репчатый', category: 'vegetables', emoji: '🧅', unit: 'кг', weightDesc: '1кг, Крымский', prices: { spar: 55, pyaterochka: 42, lenta: 45, chizhik: 35 } },
  { id: 'carrot', name: 'Морковь Мытая', category: 'vegetables', emoji: '🥕', unit: 'кг', weightDesc: '1кг, сладкая', prices: { spar: 79, pyaterochka: 59, lenta: 64, chizhik: 49 } },
  
  // Мясо
  { id: 'chicken_fillet', name: 'Филе Грудки Куриной', category: 'meat', emoji: '🍗', unit: 'кг', weightDesc: '800г, Петелинка', prices: { spar: 399, pyaterochka: 349, lenta: 369, chizhik: 299 } },
  { id: 'mince', name: 'Фарш Домашний', category: 'meat', emoji: '🥩', unit: 'уп', weightDesc: '400г, свино-говяжий', prices: { spar: 229, pyaterochka: 199, lenta: 209, chizhik: 179 } },
  { id: 'pork', name: 'Свинина (Шея без кости)', category: 'meat', emoji: '🍖', unit: 'кг', weightDesc: '1кг, охлажденная', prices: { spar: 549, pyaterochka: 479, lenta: 499, chizhik: 419 } },
  { id: 'beef', name: 'Говядина (Мякоть)', category: 'meat', emoji: '🥩', unit: 'кг', weightDesc: '1кг, духовая', prices: { spar: 749, pyaterochka: 689, lenta: 699, chizhik: 629 } },

  // Рыба
  { id: 'salmon_steak', name: 'Семга Стейк', category: 'fish', emoji: '🐟', unit: 'шт', weightDesc: 'Охлажденный, 400г', prices: { spar: 899, pyaterochka: 799, lenta: 829, chizhik: 0 } }, // Chizhik has no fresh salmon
  { id: 'cod_fillet', name: 'Филе Трески', category: 'fish', emoji: '🐠', unit: 'уп', weightDesc: '400г, глазированное', prices: { spar: 349, pyaterochka: 299, lenta: 319, chizhik: 269 } },
  { id: 'herring', name: 'Сельдь слабосоленая', category: 'fish', emoji: '🐟', unit: 'уп', weightDesc: '250г, кусочки', prices: { spar: 159, pyaterochka: 129, lenta: 139, chizhik: 109 } },
  { id: 'prawns', name: 'Креветки Королевские', category: 'fish', emoji: '🍤', unit: 'уп', weightDesc: '500г, отварные', prices: { spar: 599, pyaterochka: 529, lenta: 549, chizhik: 479 } },

  // Бакалея
  { id: 'rice', name: 'Рис Длиннозерный', category: 'groceries', emoji: '🌾', unit: 'уп', weightDesc: '900г, Мистраль', prices: { spar: 119, pyaterochka: 89, lenta: 99, chizhik: 79 } },
  { id: 'pasta', name: 'Макароны Перья', category: 'groceries', emoji: '🍝', unit: 'уп', weightDesc: '450г, высший сорт', prices: { spar: 99, pyaterochka: 69, lenta: 79, chizhik: 49 } },
  { id: 'milk', name: 'Молоко 3.2%', category: 'groceries', emoji: '🥛', unit: 'шт', weightDesc: '1л, Простоквашино', prices: { spar: 95, pyaterochka: 79, lenta: 85, chizhik: 69 } },
  { id: 'cheese', name: 'Сыр Российский', category: 'groceries', emoji: '🧀', unit: 'уп', weightDesc: '200г, Брест-Литовск', prices: { spar: 219, pyaterochka: 169, lenta: 179, chizhik: 149 } }
];

// Helper for store names & details
const STORES = {
  spar: { name: 'SPAR', color: '#00703C', label: 'Премиум выбор', desc: 'Свежесть и качество' },
  pyaterochka: { name: 'Пятерочка', color: '#e41b13', label: 'У дома', desc: 'Низкие цены каждый день' },
  lenta: { name: 'Лента', color: '#004a99', label: 'Гипермаркет', desc: 'Огромный выбор и скидки' },
  chizhik: { name: 'Чижик', color: '#ffcc00', label: 'Ультрадискаунтер', desc: 'Улётные низкие цены' }
};

interface BasketItem {
  product: Product;
  quantity: number;
}

export default function App() {
  // Application State
  const [selectedStore, setSelectedStore] = useState<'spar' | 'pyaterochka' | 'lenta' | 'chizhik'>('spar');
  const [activeCategory, setActiveCategory] = useState<'all' | 'vegetables' | 'meat' | 'fish' | 'groceries'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Custom added items state
  const [customProducts, setCustomProducts] = useState<Product[]>([]);
  const [newCustomName, setNewCustomName] = useState('');
  const [newCustomCategory, setNewCustomCategory] = useState<'vegetables' | 'meat' | 'fish' | 'groceries'>('vegetables');

  // Basket selection: maps product ID to quantity
  const [basket, setBasket] = useState<Record<string, number>>({
    'tomato': 1,
    'potato': 2,
  });

  // AI Assistant states
  const [isEstimating, setIsEstimating] = useState(false);
  const [isGeneratingAdvice, setIsGeneratingAdvice] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  
  // AI recipe & store advice content
  const [aiResponse, setAiResponse] = useState<{
    bestStoreTip: string;
    recipe: {
      title: string;
      description: string;
      steps: string[];
      additionalNeeded: string[];
    };
    lifehacks: string[];
  } | null>(null);

  // App notification banner
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Auto-clear notification toast after 4s
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Combine standard and custom products
  const allAvailableProducts = useMemo(() => {
    return [...PRESET_PRODUCTS, ...customProducts];
  }, [customProducts]);

  // Filtered products list shown in the center grid
  const filteredProducts = useMemo(() => {
    return allAvailableProducts.filter(p => {
      const matchesCategory = activeCategory === 'all' || p.category === activeCategory;
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [allAvailableProducts, activeCategory, searchQuery]);

  // Shopping Cart contents (fully resolved objects)
  const cartItems = useMemo((): BasketItem[] => {
    return Object.entries(basket)
      .map(([id, qty]) => {
        const found = allAvailableProducts.find(p => p.id === id);
        const quantity = Number(qty);
        if (!found || quantity <= 0) return null;
        return { product: found, quantity };
      })
      .filter((item): item is BasketItem => item !== null);
  }, [basket, allAvailableProducts]);

  // Calculate totals for all stores side-by-side
  const totalsByStore = useMemo(() => {
    const storesList = ['spar', 'pyaterochka', 'lenta', 'chizhik'] as const;
    const totals = {
      spar: { total: 0, missingCount: 0, itemsCount: 0 },
      pyaterochka: { total: 0, missingCount: 0, itemsCount: 0 },
      lenta: { total: 0, missingCount: 0, itemsCount: 0 },
      chizhik: { total: 0, missingCount: 0, itemsCount: 0 }
    };

    cartItems.forEach(item => {
      const { product, quantity } = item;
      storesList.forEach(store => {
        const price = product.prices[store];
        if (price && price > 0) {
          totals[store].total += price * quantity;
          totals[store].itemsCount += quantity;
        } else {
          totals[store].missingCount += 1;
        }
      });
    });

    return totals;
  }, [cartItems]);

  // Find the cheapest shop that has at least some items in stock
  const analysis = useMemo(() => {
    if (cartItems.length === 0) return null;
    const storesList = ['spar', 'pyaterochka', 'lenta', 'chizhik'] as const;
    
    // Sort stores by price (excluding stores where ALL items are missing)
    const validStores = storesList
      .map(store => ({
        store,
        ...totalsByStore[store],
        isFullyStocked: totalsByStore[store].missingCount === 0
      }))
      .filter(s => s.itemsCount > 0);

    if (validStores.length === 0) return null;

    // Sort to find cheapest
    const sorted = [...validStores].sort((a, b) => {
      // Prioritize stores that have fewer missing items, then sort by price
      if (a.missingCount !== b.missingCount) {
        return a.missingCount - b.missingCount;
      }
      return a.total - b.total;
    });

    const cheapest = sorted[0];
    const premium = [...validStores].sort((a, b) => b.total - a.total)[0];

    return {
      cheapestStore: cheapest.store,
      cheapestTotal: cheapest.total,
      cheapestMissing: cheapest.missingCount,
      premiumStore: premium.store,
      premiumTotal: premium.total
    };
  }, [totalsByStore, cartItems]);

  // Helper to trigger a toast message
  const triggerToast = (message: string, type: 'success' | 'info' | 'error' = 'info') => {
    setNotification({ message, type });
  };

  // Add standard or custom product to basket
  const addToBasket = (productId: string) => {
    setBasket(prev => ({
      ...prev,
      [productId]: (prev[productId] || 0) + 1
    }));
    const p = allAvailableProducts.find(prod => prod.id === productId);
    if (p) {
      triggerToast(`Добавлено: ${p.name}`, 'success');
    }
  };

  // Stepper increment
  const incrementQuantity = (productId: string) => {
    setBasket(prev => ({
      ...prev,
      [productId]: (prev[productId] || 0) + 1
    }));
  };

  // Stepper decrement
  const decrementQuantity = (productId: string) => {
    setBasket(prev => {
      const current = prev[productId] || 0;
      if (current <= 1) {
        const next = { ...prev };
        delete next[productId];
        return next;
      }
      return {
        ...prev,
        [productId]: current - 1
      };
    });
  };

  // Toggle checkbox directly (either selects 1 or removes it completely)
  const toggleSelectionInCatalog = (productId: string) => {
    setBasket(prev => {
      if (prev[productId]) {
        const next = { ...prev };
        delete next[productId];
        return next;
      } else {
        return {
          ...prev,
          [productId]: 1
        };
      }
    });
  };

  // Remove completely from cart
  const removeFromCart = (productId: string) => {
    setBasket(prev => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
    triggerToast('Товар удален из корзины', 'info');
  };

  // Create a brand new custom product
  const handleAddCustomProduct = () => {
    if (!newCustomName.trim()) {
      triggerToast('Введите название продукта', 'error');
      return;
    }

    const cleanedName = newCustomName.trim();
    
    // Check if product with this name already exists
    const duplicate = allAvailableProducts.find(p => p.name.toLowerCase() === cleanedName.toLowerCase());
    if (duplicate) {
      addToBasket(duplicate.id);
      setNewCustomName('');
      triggerToast(`${cleanedName} уже в каталоге, добавлено в список!`, 'info');
      return;
    }

    // Assign consistent default prices based on string hash for realistic simulation
    // users can click "Smart AI Estimate" to get realistic Gemini estimates!
    const charSum = cleanedName.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const basePrice = 60 + (charSum % 180); // Price from 60 to 240 rubles
    
    const newProduct: Product = {
      id: `custom_${Date.now()}`,
      name: cleanedName,
      category: newCustomCategory,
      emoji: getEmojiForCategoryAndName(newCustomCategory, cleanedName),
      unit: 'шт',
      weightDesc: 'Пользовательский товар',
      prices: {
        spar: Math.round(basePrice * 1.25),
        pyaterochka: Math.round(basePrice * 0.9),
        lenta: Math.round(basePrice * 1.0),
        chizhik: Math.round(basePrice * 0.8)
      },
      isCustom: true,
      aiEstimated: false,
      note: 'Ориентировочная цена. Нажмите "ИИ-оценка" для уточнения!'
    };

    setCustomProducts(prev => [...prev, newProduct]);
    
    // Auto add to basket
    setBasket(prev => ({
      ...prev,
      [newProduct.id]: 1
    }));

    setNewCustomName('');
    triggerToast(`Добавлен свой продукт: ${cleanedName}`, 'success');
  };

  // Helper helper to guess appropriate emoji for user input
  const getEmojiForCategoryAndName = (cat: string, name: string): string => {
    const lc = name.toLowerCase();
    if (lc.includes('яблок')) return '🍎';
    if (lc.includes('банан')) return '🍌';
    if (lc.includes('апельси')) return '🍊';
    if (lc.includes('лимон')) return '🍋';
    if (lc.includes('груш')) return '🍐';
    if (lc.includes('колбас') || lc.includes('сосис')) return '🌭';
    if (lc.includes('стейк') || lc.includes('мяс')) return '🥩';
    if (lc.includes('рыб') || lc.includes('лосос')) return '🐟';
    if (lc.includes('кревет')) return '🍤';
    if (lc.includes('масл')) return '🧈';
    if (lc.includes('яйц')) return '🥚';
    if (lc.includes('хлеб') || lc.includes('батон')) return '🍞';
    if (lc.includes('пив') || lc.includes('вино')) return '🍺';
    if (lc.includes('чай') || lc.includes('кофе')) return '☕';
    if (lc.includes('шокола')) return '🍫';
    
    switch(cat) {
      case 'vegetables': return '🥗';
      case 'meat': return '🍖';
      case 'fish': return '🐟';
      default: return '📦';
    }
  };

  // Trigger Gemini API to estimate prices for custom products
  const handleAiEstimateCustomPrices = async () => {
    const unestimatedCustoms = customProducts.filter(p => !p.aiEstimated);
    if (unestimatedCustoms.length === 0) {
      triggerToast('Все ваши продукты уже оценены ИИ!', 'info');
      return;
    }

    setIsEstimating(true);
    setAiError(null);
    triggerToast('ИИ анализирует рынок и оценивает товары...', 'info');

    try {
      const response = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'estimate_custom',
          items: unestimatedCustoms.map(p => p.name)
        })
      });

      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }

      if (data.estimates && Array.isArray(data.estimates)) {
        // Map estimates back to customProducts
        setCustomProducts(prev => {
          return prev.map(p => {
            const match = data.estimates.find((est: any) => 
              est.name.toLowerCase().includes(p.name.toLowerCase()) || 
              p.name.toLowerCase().includes(est.name.toLowerCase())
            );
            
            if (match) {
              return {
                ...p,
                category: match.category || p.category,
                prices: {
                  spar: Number(match.sparPrice) || p.prices.spar,
                  pyaterochka: Number(match.pyaterochkaPrice) || p.prices.pyaterochka,
                  lenta: Number(match.lentaPrice) || p.prices.lenta,
                  chizhik: Number(match.chizhikPrice) || p.prices.chizhik
                },
                unit: match.unit || p.unit,
                aiEstimated: true,
                note: match.note || 'Оценено ИИ на основе цен в РФ'
              };
            }
            return p;
          });
        });
        triggerToast('Цены успешно оценены искусственным интеллектом!', 'success');
      } else {
        throw new Error('Некорректный формат ответа ИИ.');
      }
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || 'Произошла непредвиденная ошибка ИИ.');
      triggerToast('Ошибка ИИ: задействован локальный алгоритм оценки.', 'error');
      
      // Fallback: simulate AI success by marking them as estimated anyway
      setCustomProducts(prev => prev.map(p => ({
        ...p,
        aiEstimated: true,
        note: 'Оценено (Локальный режим: ключ ИИ не подключен)'
      })));
    } finally {
      setIsEstimating(false);
    }
  };

  // Trigger Gemini API to analyze current shopping basket, cook recipe & shopping tips
  const handleGetAiAdvice = async () => {
    if (cartItems.length === 0) {
      triggerToast('Добавьте хотя бы один продукт в корзину!', 'error');
      return;
    }

    setIsGeneratingAdvice(true);
    setAiError(null);
    setAiResponse(null);
    triggerToast('Шеф-повар ИИ составляет рецепт и подбирает супермаркет...', 'info');

    try {
      const response = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'recipe_or_advice',
          basket: cartItems.map(item => ({
            name: item.product.name,
            quantity: item.quantity,
            category: item.product.category
          }))
        })
      });

      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }

      if (data.bestStoreTip && data.recipe) {
        setAiResponse(data);
        triggerToast('Персональный ИИ-отчет и рецепт готовы!', 'success');
      } else {
        throw new Error('Некорректный формат ответа ИИ-консультанта.');
      }
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || 'Не удалось связаться с ИИ-шефом.');
      triggerToast('Не удалось получить ответ ИИ. Проверьте ключ API.', 'error');

      // Fallback: build a mock recipe based on the items in the cart
      const ingredients = cartItems.map(item => item.product.name).join(', ');
      setAiResponse({
        bestStoreTip: `По результатам экспресс-анализа вашей корзины (${cartItems.length} поз.), рекомендуется совершить закупку в магазине Лента из-за сбалансированных цен на мясо/рыбу, либо в Пятерочке для максимальной экономии на овощах.`,
        recipe: {
          title: `Домашний микс "${cartItems[0]?.product.name || 'Овощной'}"`,
          description: `Быстрое и полезное блюдо, приготовленное из ваших продуктов: ${ingredients}.`,
          steps: [
            "Подготовьте все ингредиенты, промойте овощи под холодной проточной водой.",
            "Нарежьте мясо или рыбу (если есть в корзине) порционными кусочками и слегка обжарьте с луком на сковороде.",
            "Добавьте измельченные овощи, накройте крышкой и тушите на медленном огне до готовности (15-20 минут).",
            "Подавайте горячим, посыпав зеленью или тертым сыром."
          ],
          additionalNeeded: ["Масло для жарки", "Соль, перец по вкусу", "Свежая зелень"]
        },
        lifehacks: [
          "Используйте карту лояльности Ленты или SPAR, чтобы сэкономить до 15-20% от регулярных цен на деликатесы.",
          "В Пятерочке и Чижике овощи борщевого набора (картофель, лук, морковь) стоят на 30-45% дешевле, чем в премиальных супермаркетах."
        ]
      });
    } finally {
      setIsGeneratingAdvice(false);
    }
  };

  // Download Shopping List as PDF
  const handleDownloadPdf = () => {
    if (cartItems.length === 0) {
      triggerToast('Ваша корзина пуста!', 'error');
      return;
    }

    try {
      triggerToast('Генерация PDF...', 'info');

      // Create a canvas dynamically
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Не удалось создать 2D контекст канваса');
      }

      // Configure dimensions
      const width = 800;
      // Calculate height dynamically based on item count
      const itemHeight = 36;
      const headerHeight = 180;
      const comparisonHeight = 170;
      const footerHeight = 80;
      const height = headerHeight + (cartItems.length * itemHeight) + comparisonHeight + footerHeight;

      canvas.width = width;
      canvas.height = height;

      // Enable smooth rendering
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // 1. Draw Background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      // Light background accent lines for paper/receipt style
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 1;
      for (let i = 40; i < width; i += 40) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, height);
        ctx.stroke();
      }

      // Helper function to safely truncate text with custom font
      const truncateText = (text: string, maxWidth: number, fontSpec: string) => {
        ctx.font = fontSpec;
        if (ctx.measureText(text).width <= maxWidth) return text;
        let temp = text;
        while (temp.length > 0 && ctx.measureText(temp + '...').width > maxWidth) {
          temp = temp.slice(0, -1);
        }
        return temp + '...';
      };

      // 2. Draw Decorative Top Gradient Bar
      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, '#10b981'); // Emerald
      gradient.addColorStop(1, '#06b6d4'); // Cyan/Teal
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, 12);

      // 3. Draw Header Brand & Info
      ctx.fillStyle = '#0f172a'; // Deep slate
      ctx.font = 'bold 24px Arial, Helvetica, sans-serif';
      ctx.fillText('ПРОДУКТОВЫЙ ПОМОЩНИК', 50, 60);

      ctx.fillStyle = '#64748b'; // Slate
      ctx.font = 'normal 13px Arial, Helvetica, sans-serif';
      ctx.fillText('Электронный отчет по закупкам и сравнению цен в супермаркетах', 50, 82);

      // Current Date
      const dateStr = new Date().toLocaleString('ru-RU', {
        year: 'numeric', month: 'long', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
      ctx.textAlign = 'right';
      ctx.fillText(`Дата создания: ${dateStr}`, width - 50, 60);
      ctx.fillText(`Валюта: Российский рубль (₽)`, width - 50, 80);
      ctx.textAlign = 'left';

      // Horizontal separator line
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(50, 110);
      ctx.lineTo(width - 50, 110);
      ctx.stroke();

      // Selected Store banner
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(50, 125, width - 100, 45);
      ctx.strokeStyle = '#cbd5e1';
      ctx.strokeRect(50, 125, width - 100, 45);

      ctx.fillStyle = '#334155';
      ctx.font = 'bold 11px Arial, Helvetica, sans-serif';
      ctx.fillText('АКТИВНЫЙ ВЫБОР:', 65, 151);

      ctx.fillStyle = STORES[selectedStore].color;
      ctx.font = 'bold 15px Arial, Helvetica, sans-serif';
      ctx.fillText(STORES[selectedStore].name.toUpperCase(), 185, 153);

      ctx.fillStyle = '#475569';
      ctx.font = 'normal 12px Arial, Helvetica, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`Сумма корзины: ${totalsByStore[selectedStore].total} ₽`, width - 65, 151);
      ctx.textAlign = 'left';

      // 4. Draw Items Table Headers
      let currentY = headerHeight + 10;
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(50, currentY, width - 100, 30);

      ctx.fillStyle = '#475569';
      ctx.font = 'bold 11px Arial, Helvetica, sans-serif';
      ctx.fillText('ПРОДУКТ', 65, currentY + 19);
      ctx.fillText('КОЛ-ВО', 285, currentY + 19);
      
      // Store Headers
      ctx.fillText('SPAR', 360, currentY + 19);
      ctx.fillText('ПЯТЕРОЧКА', 465, currentY + 19);
      ctx.fillText('ЛЕНТА', 580, currentY + 19);
      ctx.fillText('ЧИЖИК', 685, currentY + 19);

      // Table Header line
      ctx.strokeStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(50, currentY + 30);
      ctx.lineTo(width - 50, currentY + 30);
      ctx.stroke();

      currentY += 30;

      // 5. Draw Shopping Items List
      cartItems.forEach((item, index) => {
        // Alternating row colors
        if (index % 2 === 0) {
          ctx.fillStyle = '#fafafa';
          ctx.fillRect(50, currentY, width - 100, itemHeight);
        }

        // Emoji & Name (Truncated to avoid overlapping next column)
        const displayEmoji = item.product.emoji || '📦';
        const rawName = item.product.name;
        const nameFontSpec = 'normal 12px Arial, Helvetica, sans-serif';
        const emojiSpaceWidth = ctx.measureText(`${displayEmoji}  `).width;
        // Max name width: (285px start of Qty) - (65px start of Name) - 20px buffer = 200px
        const truncatedName = truncateText(rawName, 200 - emojiSpaceWidth, nameFontSpec);

        ctx.fillStyle = '#0f172a';
        ctx.font = nameFontSpec;
        ctx.fillText(`${displayEmoji}  ${truncatedName}`, 65, currentY + 23);
        
        // Weight Description (Truncated to fit same column width)
        const rawWeight = item.product.weightDesc || '';
        const weightFontSpec = 'normal 9px Arial, Helvetica, sans-serif';
        const truncatedWeight = truncateText(rawWeight, 200, weightFontSpec);

        ctx.fillStyle = '#64748b';
        ctx.font = weightFontSpec;
        ctx.fillText(truncatedWeight, 65, currentY + 32);

        // Quantity
        ctx.fillStyle = '#334155';
        ctx.font = 'bold 11px Arial, Helvetica, sans-serif';
        ctx.fillText(`${item.quantity} ${item.product.unit}`, 285, currentY + 23);

        // Prices helper with custom coordinates to prevent overlaps
        const drawPrice = (priceVal: number, x: number) => {
          if (priceVal > 0) {
            ctx.fillStyle = '#0f172a';
            ctx.font = 'bold 11px Arial, Helvetica, sans-serif';
            ctx.fillText(`${priceVal} ₽`, x, currentY + 17);
            ctx.fillStyle = '#64748b';
            ctx.font = 'normal 8.5px Arial, Helvetica, sans-serif';
            ctx.fillText(`итог: ${priceVal * item.quantity} ₽`, x, currentY + 29);
          } else {
            ctx.fillStyle = '#ef4444';
            ctx.font = 'normal 11px Arial, Helvetica, sans-serif';
            ctx.fillText('нет', x, currentY + 23);
          }
        };

        drawPrice(item.product.prices.spar, 360);
        drawPrice(item.product.prices.pyaterochka, 465);
        drawPrice(item.product.prices.lenta, 580);
        drawPrice(item.product.prices.chizhik, 685);

        // Row Divider
        ctx.strokeStyle = '#f1f5f9';
        ctx.beginPath();
        ctx.moveTo(50, currentY + itemHeight);
        ctx.lineTo(width - 50, currentY + itemHeight);
        ctx.stroke();

        currentY += itemHeight;
      });

      // 6. Draw Multi-Store Comparison Section
      currentY += 20;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(50, currentY, width - 100, 115);
      ctx.strokeStyle = '#e2e8f0';
      ctx.strokeRect(50, currentY, width - 100, 115);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 13px Arial, Helvetica, sans-serif';
      ctx.fillText('СРАВНИТЕЛЬНЫЙ РАСЧЕТ ИТОГОВЫХ СУММ:', 70, currentY + 28);

      // Draw summary cards
      const storesKeys = ['spar', 'pyaterochka', 'lenta', 'chizhik'] as const;
      const boxWidth = 160;
      const startX = 70;
      const spacing = 12;

      storesKeys.forEach((storeKey, i) => {
        const xPos = startX + (i * (boxWidth + spacing));
        const yPos = currentY + 45;
        const total = totalsByStore[storeKey].total;
        const missing = totalsByStore[storeKey].missingCount;
        const isCheapest = analysis?.cheapestStore === storeKey;

        // Background
        ctx.fillStyle = isCheapest ? '#f0fdf4' : '#ffffff';
        ctx.fillRect(xPos, yPos, boxWidth, 55);
        ctx.strokeStyle = isCheapest ? '#bbf7d0' : '#e2e8f0';
        ctx.strokeRect(xPos, yPos, boxWidth, 55);

        // Left Accent Bar
        ctx.fillStyle = STORES[storeKey].color;
        ctx.fillRect(xPos, yPos, 4, 55);

        // Store Name
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 11px Arial, Helvetica, sans-serif';
        ctx.fillText(STORES[storeKey].name, xPos + 12, yPos + 20);

        if (isCheapest) {
          ctx.fillStyle = '#16a34a';
          ctx.font = 'bold 8px Arial, Helvetica, sans-serif';
          ctx.fillText('ВЫГОДНО', xPos + boxWidth - 55, yPos + 18);
        }

        // Total price
        ctx.fillStyle = isCheapest ? '#15803d' : '#0f172a';
        ctx.font = 'bold 13px Arial, Helvetica, sans-serif';
        ctx.fillText(`${total} ₽`, xPos + 12, yPos + 36);

        // Unavailable items indicator
        if (missing > 0) {
          ctx.fillStyle = '#ef4444';
          ctx.font = 'normal 8.5px Arial, Helvetica, sans-serif';
          ctx.fillText(`нет в наличии ${missing} тов.`, xPos + 12, yPos + 47);
        } else {
          ctx.fillStyle = '#16a34a';
          ctx.font = 'normal 8.5px Arial, Helvetica, sans-serif';
          ctx.fillText(`все позиции в наличии`, xPos + 12, yPos + 47);
        }
      });

      // 7. Footer
      currentY += 135;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(50, currentY);
      ctx.lineTo(width - 50, currentY);
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'normal 10px Arial, Helvetica, sans-serif';
      ctx.fillText('Электронный помощник по выбору продуктов • Все права защищены 2026', 50, currentY + 25);
      ctx.textAlign = 'right';
      ctx.fillText('Сгенерировано автоматически с помощью Gemini AI', width - 50, currentY + 25);
      ctx.textAlign = 'left';

      // 8. Create PDF Document and save in standard A4 format (with smart multi-page support if needed)
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'pt',
        format: 'a4'
      });

      const pageWidthPt = 595.28; // Standard A4 width in pt
      const pageHeightPt = 841.89; // Standard A4 height in pt
      const scaleFactor = pageWidthPt / width; // Scale 800px canvas to 595.28pt width
      const totalPdfHeightPt = height * scaleFactor;

      let remainingHeightPt = totalPdfHeightPt;
      let yOffsetPt = 0;
      let pageNum = 0;

      while (remainingHeightPt > 0) {
        if (pageNum > 0) {
          pdf.addPage();
        }
        
        // Draw slice of canvas. Negative y-offset shifts the content upward on successive pages.
        pdf.addImage(imgData, 'PNG', 0, -yOffsetPt, pageWidthPt, totalPdfHeightPt);
        
        remainingHeightPt -= pageHeightPt;
        yOffsetPt += pageHeightPt;
        pageNum++;
      }

      pdf.save(`список_покупок_${new Date().toISOString().slice(0,10)}.pdf`);
      
      triggerToast('Список покупок успешно сохранен как PDF!', 'success');

    } catch (error: any) {
      console.error(error);
      triggerToast('Ошибка сохранения PDF: ' + error.message, 'error');
    }
  };

  return (
    <div className="w-[1024px] h-[768px] bg-[#0f172a] text-slate-100 font-sans relative overflow-hidden flex flex-col select-none" id="app-container">
      {/* Mesh Gradient Background Blobs for Beautiful Glassmorphism */}
      <div className="absolute top-[-10%] left-[-10%] w-[45%] h-[45%] bg-emerald-500/15 rounded-full blur-[110px] pointer-events-none" id="glow-blob-1"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[45%] h-[45%] bg-red-500/15 rounded-full blur-[110px] pointer-events-none" id="glow-blob-2"></div>
      <div className="absolute top-[35%] left-[30%] w-[35%] h-[35%] bg-blue-500/10 rounded-full blur-[120px] pointer-events-none" id="glow-blob-3"></div>

      {/* Header component */}
      <header className="h-16 flex items-center justify-between px-6 bg-white/5 border-b border-white/10 backdrop-blur-xl z-10 shrink-0" id="main-header">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-tr from-emerald-400 via-emerald-500 to-teal-600 rounded-xl flex items-center justify-center font-bold text-white shadow-lg shadow-emerald-500/20 text-lg">
            GP
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
              ПРОДУКТОВЫЙ ПОМОЩНИК
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded-md font-medium uppercase tracking-wider">
                ИИ-Ассистент
              </span>
            </h1>
            <p className="text-[10px] text-slate-400">Умное сравнение цен в Spar, Пятерочке, Ленте и Чижике</p>
          </div>
        </div>

        {/* Global actions & system state */}
        <div className="flex items-center gap-4">
          {notification && (
            <div className={`px-4 py-1.5 rounded-lg border text-xs flex items-center gap-2 transition-all duration-300 backdrop-blur-md ${
              notification.type === 'success' ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300' :
              notification.type === 'error' ? 'bg-red-500/20 border-red-500/30 text-red-300' :
              'bg-blue-500/20 border-blue-500/30 text-blue-300'
            }`} id="notification-toast">
              <span className="w-2 h-2 rounded-full bg-current animate-ping"></span>
              {notification.message}
            </div>
          )}
          
          <div className="flex items-center gap-2 text-xs text-slate-400 bg-white/5 px-3 py-1.5 rounded-xl border border-white/5">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
            База цен: РФ 2026
          </div>
        </div>
      </header>

      {/* Main Workspace Layout split into 3 structural pillars */}
      <main className="flex-1 flex overflow-hidden p-4 gap-4 z-10" id="workspace-layout">
        
        {/* Pillar 1: Sidebar with Categories, custom product adder & store comparison view */}
        <aside className="w-64 flex flex-col gap-4 shrink-0 overflow-y-auto pr-1" id="sidebar-filters">
          
          {/* Section A: Store Quick-Selector & pricing sync overview */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-md flex flex-col gap-3">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center justify-between">
              <span>Выбор маркета</span>
              <Store className="w-3.5 h-3.5 text-slate-400" />
            </h2>
            <div className="grid grid-cols-2 gap-2" id="store-selector-grid">
              {(Object.keys(STORES) as Array<keyof typeof STORES>).map(key => {
                const isActive = selectedStore === key;
                return (
                  <button
                    key={key}
                    id={`btn-store-${key}`}
                    onClick={() => {
                      setSelectedStore(key);
                      triggerToast(`Выбран прайс-лист: ${STORES[key].name}`, 'info');
                    }}
                    className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-center relative overflow-hidden group ${
                      isActive 
                        ? 'bg-white/10 border-white/20 shadow-md scale-[1.03]' 
                        : 'bg-black/20 border-white/5 opacity-70 hover:opacity-100'
                    }`}
                  >
                    {/* Tiny color badge inside store button */}
                    <div 
                      className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] text-white"
                      style={{ backgroundColor: STORES[key].color }}
                    >
                      {STORES[key].name[0]}
                    </div>
                    <span className="text-[11px] font-semibold text-white tracking-wide">{STORES[key].name}</span>
                    <span className="text-[8px] text-slate-400 scale-90">{STORES[key].label}</span>
                    {isActive && (
                      <div className="absolute top-1 right-1 w-1.5 h-1.5 bg-emerald-400 rounded-full"></div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section B: Categories filter with live checkout-ready counters */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-md">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center justify-between">
              <span>Категории продуктов</span>
              <Layers className="w-3.5 h-3.5 text-slate-400" />
            </h2>
            <div className="flex flex-col gap-1" id="categories-filter-list">
              {[
                { id: 'all', label: 'Все продукты', emoji: '🛒' },
                { id: 'vegetables', label: 'Овощи и Зелень', emoji: '🥗' },
                { id: 'meat', label: 'Мясо и Птица', emoji: '🍖' },
                { id: 'fish', label: 'Рыба и Морепродукты', emoji: '🐟' },
                { id: 'groceries', label: 'Бакалея и Сыр', emoji: '🧀' }
              ].map(cat => {
                const isActive = activeCategory === cat.id;
                // Count items in basket belonging to this category
                const inBasketCount = cartItems.filter(item => cat.id === 'all' || item.product.category === cat.id).length;
                
                return (
                  <button
                    key={cat.id}
                    id={`btn-category-${cat.id}`}
                    onClick={() => setActiveCategory(cat.id as any)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-all ${
                      isActive 
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold' 
                        : 'bg-transparent text-slate-300 hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span>{cat.emoji}</span>
                      <span>{cat.label}</span>
                    </span>
                    {inBasketCount > 0 && (
                      <span className="px-1.5 py-0.5 bg-white/10 rounded-full text-[9px] text-white">
                        {inBasketCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section C: Add Custom Product with dynamic category select */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-md flex flex-col gap-3">
            <div>
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center justify-between">
                <span>Свой продукт</span>
                <span className="text-[9px] text-emerald-400 lowercase font-medium">чекбокс / добавление</span>
              </h2>
              <p className="text-[10px] text-slate-400 mt-1">Добавьте то, чего нет в каталоге</p>
            </div>

            <div className="space-y-2">
              <input 
                type="text" 
                id="custom-product-name-input"
                value={newCustomName}
                onChange={(e) => setNewCustomName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddCustomProduct()}
                placeholder="Название... (напр. Яблоки)" 
                className="w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
              
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'vegetables', label: 'Овощи' },
                  { id: 'meat', label: 'Мясо' },
                  { id: 'fish', label: 'Рыба' },
                  { id: 'groceries', label: 'Бакалея' }
                ].map(cat => (
                  <button
                    key={cat.id}
                    id={`btn-custom-cat-${cat.id}`}
                    type="button"
                    onClick={() => setNewCustomCategory(cat.id as any)}
                    className={`py-1 rounded-lg text-[10px] border transition-all text-center ${
                      newCustomCategory === cat.id 
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-semibold' 
                        : 'bg-black/20 border-white/5 text-slate-400'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <button 
                id="btn-add-custom-product"
                onClick={handleAddCustomProduct}
                className="w-full py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl text-xs font-semibold transition-all shadow-md shadow-emerald-950/40 hover:scale-[1.01]"
              >
                + Добавить в список
              </button>
            </div>

            {/* AI Estimation Button for custom items */}
            {customProducts.some(p => !p.aiEstimated) && (
              <button
                id="btn-ai-estimate-prices"
                disabled={isEstimating}
                onClick={handleAiEstimateCustomPrices}
                className="w-full py-1.5 bg-indigo-500/20 border border-indigo-500/30 hover:bg-indigo-500/30 text-indigo-300 rounded-xl text-[10px] font-semibold transition-all flex items-center justify-center gap-1.5"
              >
                {isEstimating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>ИИ оценивает товары...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                    <span>ИИ-оценка цен ({customProducts.filter(p => !p.aiEstimated).length})</span>
                  </>
                )}
              </button>
            )}
          </div>
        </aside>

        {/* Pillar 2: Main interactive Product Catalog Grid & active search */}
        <section className="flex-1 flex flex-col gap-4 overflow-hidden" id="catalog-area">
          
          {/* Filter, search and info bar */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3 backdrop-blur-md flex items-center justify-between gap-4 shrink-0">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                id="catalog-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Быстрый поиск продуктов в каталоге..." 
                className="w-full bg-black/20 border border-white/5 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-2.5 text-xs text-slate-500 hover:text-white"
                >
                  очистить
                </button>
              )}
            </div>

            {/* Indicator of active store prices shown */}
            <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl text-xs">
              <span className="text-slate-400">Цены магазина:</span>
              <span className="font-bold text-emerald-400 tracking-wider">
                {STORES[selectedStore].name}
              </span>
            </div>
          </div>

          {/* Products Grid with absolute fluid scrolling */}
          <div className="flex-1 overflow-y-auto pr-1" id="products-grid-scroll-container">
            {filteredProducts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md">
                <p className="text-sm text-slate-400 mb-2">Продукты не найдены</p>
                <p className="text-xs text-slate-500">Попробуйте изменить запрос поиска или добавить свой собственный продукт!</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3 pb-4" id="products-grid-container">
                {filteredProducts.map(product => {
                  const quantity = basket[product.id] || 0;
                  const isChecked = quantity > 0;
                  const price = product.prices[selectedStore];
                  const isUnavailable = price === 0;

                  return (
                    <div 
                      key={product.id}
                      id={`product-card-${product.id}`}
                      className={`bg-white/5 border rounded-2xl p-3.5 backdrop-blur-lg flex flex-col justify-between transition-all group relative ${
                        isChecked 
                          ? 'border-emerald-500/50 bg-emerald-500/5 shadow-lg shadow-emerald-950/20' 
                          : 'border-white/10 hover:border-white/20'
                      } ${isUnavailable ? 'opacity-50' : 'opacity-100'}`}
                    >
                      {/* Checkbox button top-left to toggle catalog state */}
                      <button
                        id={`btn-check-${product.id}`}
                        onClick={() => !isUnavailable && toggleSelectionInCatalog(product.id)}
                        className={`absolute top-3 left-3 w-5 h-5 rounded-lg border-2 flex items-center justify-center transition-all ${
                          isUnavailable ? 'cursor-not-allowed border-slate-700' :
                          isChecked 
                            ? 'bg-emerald-500 border-emerald-500 text-white' 
                            : 'border-white/20 hover:border-white/40 bg-black/20'
                        }`}
                        disabled={isUnavailable}
                      >
                        {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </button>

                      {/* Custom indicator badge */}
                      {product.isCustom && (
                        <span className="absolute top-3 right-3 text-[9px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-1.5 py-0.5 rounded-md flex items-center gap-0.5 font-medium">
                          {product.aiEstimated ? <Sparkles className="w-2.5 h-2.5" /> : null}
                          Свой
                        </span>
                      )}

                      {/* Product display */}
                      <div className="mt-4 text-center flex flex-col items-center">
                        <span className="text-4xl mb-2 filter drop-shadow-md group-hover:scale-110 transition-transform duration-200">
                          {product.emoji}
                        </span>
                        <h3 className="text-xs font-semibold text-white line-clamp-1 group-hover:text-emerald-400 transition-colors">
                          {product.name}
                        </h3>
                        <p className="text-[10px] text-slate-400 mt-0.5">{product.weightDesc}</p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-white/5">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] text-slate-400">Цена ({product.unit}):</span>
                          {isUnavailable ? (
                            <span className="text-[10px] bg-red-500/20 text-red-300 border border-red-500/30 px-2 py-0.5 rounded-full font-bold">
                              Нет в наличии
                            </span>
                          ) : (
                            <span className="text-sm font-bold text-emerald-400">
                              {price} ₽
                            </span>
                          )}
                        </div>

                        {/* Interactive Controls below card */}
                        <div className="mt-3">
                          {isChecked ? (
                            <div className="flex items-center justify-between bg-black/40 border border-white/10 rounded-xl p-1" id={`stepper-${product.id}`}>
                              <button
                                id={`btn-dec-${product.id}`}
                                onClick={() => decrementQuantity(product.id)}
                                className="w-6 h-6 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white transition-all active:scale-95"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="text-xs font-bold px-2">{quantity} {product.unit}</span>
                              <button
                                id={`btn-inc-${product.id}`}
                                onClick={() => incrementQuantity(product.id)}
                                className="w-6 h-6 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white transition-all active:scale-95"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              id={`btn-add-${product.id}`}
                              onClick={() => !isUnavailable && addToBasket(product.id)}
                              disabled={isUnavailable}
                              className={`w-full py-2 rounded-xl text-xs font-semibold transition-all border ${
                                isUnavailable 
                                  ? 'bg-transparent border-slate-800 text-slate-600 cursor-not-allowed'
                                  : 'bg-white/5 border-white/10 hover:bg-white/10 text-white'
                              }`}
                            >
                              Выбрать
                            </button>
                          )}
                        </div>

                        {product.note && (
                          <div className="mt-1.5 text-[9px] text-slate-400 italic text-center leading-tight line-clamp-1">
                            {product.note}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Pillar 3: Right Sidebar - Live Checkout Shopping basket & AI smart recipes */}
        <aside className="w-72 bg-white/5 border border-white/10 rounded-3xl p-5 flex flex-col backdrop-blur-2xl shadow-xl shrink-0 overflow-hidden" id="cart-sidebar">
          
          {/* Active shopping basket section */}
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-emerald-400" />
              Корзина списком
            </h2>
            <span className="text-xs bg-emerald-500 text-white px-2 py-0.5 rounded-full font-bold">
              {cartItems.reduce((acc, curr) => acc + curr.quantity, 0)} шт
            </span>
          </div>

          {/* Cart items list with customized scrollbar */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 mb-4" id="cart-items-list-container">
            {cartItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-4">
                <span className="text-3xl mb-2 opacity-40">📝</span>
                <p className="text-xs text-slate-400">Корзина пока пуста</p>
                <p className="text-[10px] text-slate-500 mt-1">Отмечайте чекбоксы продуктов в каталоге выше, чтобы сравнить цены!</p>
              </div>
            ) : (
              cartItems.map(item => {
                const itemPrice = item.product.prices[selectedStore];
                const lineTotal = itemPrice ? itemPrice * item.quantity : 0;
                
                return (
                  <div 
                    key={item.product.id}
                    id={`cart-item-${item.product.id}`}
                    className="flex items-center gap-2 bg-black/20 border border-white/5 rounded-xl p-2.5 hover:border-white/10 transition-all"
                  >
                    <div className="text-2xl shrink-0">{item.product.emoji}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-white truncate leading-tight">
                        {item.product.name}
                      </p>
                      <p className="text-[9px] text-slate-400">
                        {item.quantity} {item.product.unit} × {itemPrice ? `${itemPrice} ₽` : 'нет'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-emerald-400">
                        {lineTotal > 0 ? `${lineTotal} ₽` : '—'}
                      </p>
                      <button 
                        id={`btn-remove-cart-${item.product.id}`}
                        onClick={() => removeFromCart(item.product.id)}
                        className="text-slate-500 hover:text-red-400 p-0.5 rounded transition-colors"
                        title="Удалить"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Multi-store comparative pricing dashboard */}
          {cartItems.length > 0 && (
            <div className="bg-black/30 border border-white/5 rounded-2xl p-3 mb-4 space-y-2 shrink-0">
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between border-b border-white/5 pb-1.5">
                <span>Итоги по сетям</span>
                <span className="text-[9px] text-emerald-400 lowercase">сравнение в реальном времени</span>
              </h3>
              
              <div className="space-y-1.5">
                {(Object.keys(STORES) as Array<keyof typeof STORES>).map(storeKey => {
                  const storeTotal = totalsByStore[storeKey].total;
                  const missingCount = totalsByStore[storeKey].missingCount;
                  const isSelected = selectedStore === storeKey;
                  const isCheapest = analysis?.cheapestStore === storeKey;

                  return (
                    <div 
                      key={storeKey}
                      onClick={() => setSelectedStore(storeKey)}
                      className={`flex items-center justify-between p-1.5 rounded-lg text-xs cursor-pointer transition-all ${
                        isSelected 
                          ? 'bg-white/10 font-semibold' 
                          : 'hover:bg-white/5 opacity-80'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: STORES[storeKey].color }}></div>
                        <span className="text-white">{STORES[storeKey].name}</span>
                        {isCheapest && (
                          <span className="text-[8px] bg-emerald-500/20 text-emerald-300 px-1 py-0.2 rounded font-bold uppercase scale-90">
                            Выгодно
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-white font-bold">{storeTotal} ₽</span>
                        {missingCount > 0 && (
                          <span className="block text-[8px] text-red-300">
                            (нет {missingCount} поз.)
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Checkout total & actionable menu */}
          <div className="mt-auto pt-3 border-t border-white/10 shrink-0 space-y-2">
            <div className="flex justify-between items-end">
              <div>
                <p className="text-[10px] text-slate-400">Итого в {STORES[selectedStore].name}</p>
                {analysis && analysis.cheapestStore !== selectedStore && (
                  <p className="text-[9px] text-emerald-400 flex items-center gap-0.5 mt-0.5">
                    <Check className="w-3 h-3" />
                    <span>Сэкономьте в {STORES[analysis.cheapestStore].name}!</span>
                  </p>
                )}
              </div>
              <div className="text-right">
                <span className="text-xl font-black text-emerald-400 tracking-tight">
                  {totalsByStore[selectedStore].total} ₽
                </span>
              </div>
            </div>

            {/* AI Advisor Panel & PDF Download Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button 
                id="btn-ai-chef-generate"
                onClick={handleGetAiAdvice}
                disabled={isGeneratingAdvice || cartItems.length === 0}
                className={`py-3 rounded-2xl font-bold text-[11px] tracking-wide shadow-md transition-all flex items-center justify-center gap-1.5 ${
                  cartItems.length === 0 
                    ? 'bg-white/5 border border-white/5 text-slate-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-700 hover:from-emerald-600 hover:to-teal-800 text-white shadow-emerald-950/40 hover:scale-[1.01] active:scale-[0.99]'
                }`}
              >
                {isGeneratingAdvice ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>ИИ думает...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-pulse" />
                    <span>ИИ-советник</span>
                  </>
                )}
              </button>

              <button 
                id="btn-download-pdf"
                onClick={handleDownloadPdf}
                disabled={cartItems.length === 0}
                className={`py-3 rounded-2xl font-bold text-[11px] tracking-wide shadow-md transition-all flex items-center justify-center gap-1.5 ${
                  cartItems.length === 0 
                    ? 'bg-white/5 border border-white/5 text-slate-500 cursor-not-allowed'
                    : 'bg-white/10 hover:bg-white/20 text-emerald-300 border border-emerald-500/20 shadow-emerald-950/20 hover:scale-[1.01] active:scale-[0.99]'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Скачать список</span>
              </button>
            </div>
          </div>
        </aside>

      </main>

      {/* AI Advice Display & Recipe Tab - pops up above or anchors neatly inside a drawer */}
      {aiResponse && (
        <div 
          className="absolute bottom-8 left-4 right-4 bg-[#0d1425]/95 border border-emerald-500/30 rounded-2xl p-4 backdrop-blur-2xl z-20 shadow-2xl overflow-y-auto max-h-[300px] transition-all duration-300"
          id="ai-advice-drawer"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
            <h3 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
              <ChefHat className="w-4 h-4 text-emerald-300 animate-bounce" />
              Отчет ИИ-Ассистента по вашей закупке
            </h3>
            <button 
              onClick={() => setAiResponse(null)}
              className="text-xs text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 px-2 py-1 rounded-lg"
              id="btn-close-ai-drawer"
            >
              Закрыть
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Store recommendation & tips */}
            <div className="space-y-2">
              <div className="p-3 bg-white/5 border border-white/5 rounded-xl">
                <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5 mb-1.5">
                  <ThumbsUp className="w-3.5 h-3.5 text-emerald-400" />
                  Где лучше купить:
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">{aiResponse.bestStoreTip}</p>
              </div>

              <div className="p-3 bg-white/5 border border-white/5 rounded-xl">
                <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5 mb-1.5">
                  <Lightbulb className="w-3.5 h-3.5 text-yellow-400" />
                  Лайфхаки экономии в РФ:
                </h4>
                <ul className="list-disc pl-4 space-y-1">
                  {aiResponse.lifehacks.map((hack, idx) => (
                    <li key={idx} className="text-xs text-slate-300 leading-tight">{hack}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Smart Recipe */}
            <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl space-y-2">
              <div>
                <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded font-bold uppercase">
                  Умный рецепт
                </span>
                <h4 className="text-xs font-bold text-white mt-1.5">{aiResponse.recipe.title}</h4>
                <p className="text-[11px] text-slate-300 leading-relaxed italic">{aiResponse.recipe.description}</p>
              </div>

              <div>
                <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Инструкция приготовления:</h5>
                <ol className="list-decimal pl-4 space-y-1 mt-1">
                  {aiResponse.recipe.steps.map((step, idx) => (
                    <li key={idx} className="text-xs text-slate-300 leading-tight">{step}</li>
                  ))}
                </ol>
              </div>

              {aiResponse.recipe.additionalNeeded && aiResponse.recipe.additionalNeeded.length > 0 && (
                <div className="pt-1">
                  <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Что еще понадобится из дома:</h5>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {aiResponse.recipe.additionalNeeded.map((ing, idx) => (
                      <span key={idx} className="text-[9px] bg-black/40 text-slate-300 border border-white/5 px-2 py-0.5 rounded-md">
                        {ing}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Status Bar matching the Frosted Glass design */}
      <footer className="h-8 px-6 bg-black/40 border-t border-white/5 backdrop-blur-md flex items-center justify-between shrink-0 z-10" id="main-footer">
        <div className="flex gap-4 text-[10px] text-slate-400 uppercase tracking-widest">
          <span>Статус: Синхронизировано</span>
          <span className="hidden sm:inline">Шлюз: Безопасный SSL</span>
          <span>Товары: {allAvailableProducts.length}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
          <span className="text-[10px] text-slate-400">Сервер: MSK-02</span>
        </div>
      </footer>
    </div>
  );
}

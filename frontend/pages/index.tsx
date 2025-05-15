import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { useRouter } from 'next/router';

interface Product {
    id: number;
    name: string;
    image: string;
    priceFisica: number;
    priceJuridica: number;
}

interface Category {
    id: number;
    name: string;
}

interface Subcategory {
    id: number;
    name: string;
    products: Product[];
}

interface CartItem {
    name: string;
    image: string;
    price: number;
    quantity: number;
    totalPrice: number;
}

interface Cart {
    [key: number]: CartItem;
}

interface HomePageProps {
    categoriesData: Category[];
    recentProductsData: Product[];
    userType: 'fisica' | 'juridica';
}

function HomePage({ categoriesData, recentProductsData, userType }: HomePageProps) {
    const [categories, setCategories] = useState<Category[]>(categoriesData);
    const [selectedCategory, setSelectedCategory] = useState<Category | null>(categories[0] || null);
    const [groupedProducts, setGroupedProducts] = useState<Subcategory[]>([]);
    const [recentProducts, setRecentProducts] = useState<Product[]>(recentProductsData);
    const [cart, setCart] = useState<Cart>({});
    const [username, setUsername] = useState<string | null>(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('username') || null;
        }
        return null;
    });
    const [searchQuery, setSearchQuery] = useState<string>('');
    const router = useRouter();

    useEffect(() => {
        if (selectedCategory) {
            fetchGroupedProducts(selectedCategory.id);
        }
    }, [selectedCategory]);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const savedCart = localStorage.getItem('cart');
            setCart(savedCart ? JSON.parse(savedCart) : {});
        }
    }, []);

    const fetchGroupedProducts = async (categoryId: number): Promise<void> => {
        try {
            const response = await axios.get(`http://localhost:8080/api/categories/${categoryId}/subcategories/all/grouped_products/`);
            setGroupedProducts(response.data);
        } catch (error) {
            console.error(error);
        }
    };

    const saveCartToLocalStorage = (updatedCart: Cart): void => {
        localStorage.setItem('cart', JSON.stringify(updatedCart));
    };

    const addToCart = (product: Product): void => {
        setCart(prevCart => {
            const productId = product.id;
            const quantity = prevCart[productId] ? prevCart[productId].quantity + 1 : 1;
            const priceKey = userType === 'juridica' ? 'priceJuridica' : 'priceFisica';
            const totalPrice = product[priceKey] * quantity;

            const updatedCart = {
                ...prevCart,
                [productId]: {
                    name: product.name,
                    image: product.image,
                    price: product[priceKey],
                    quantity,
                    totalPrice
                }
            };

            saveCartToLocalStorage(updatedCart);
            return updatedCart;
        });
    };

    const incrementQuantity = (productId: number): void => {
        setCart(prevCart => {
            const priceKey = userType === 'juridica' ? 'priceJuridica' : 'priceFisica';
            const updatedCart = {
                ...prevCart,
                [productId]: {
                    ...prevCart[productId],
                    quantity: prevCart[productId].quantity + 1,
                    totalPrice: prevCart[productId].price * (prevCart[productId].quantity + 1)
                }
            };
            saveCartToLocalStorage(updatedCart);
            return updatedCart;
        });
    };

    const decrementQuantity = (productId: number): void => {
        setCart(prevCart => {
            const priceKey = userType === 'juridica' ? 'priceJuridica' : 'priceFisica';
            const updatedCart = {
                ...prevCart,
                [productId]: {
                    ...prevCart[productId],
                    quantity: prevCart[productId].quantity - 1,
                    totalPrice: prevCart[productId].price * (prevCart[productId].quantity - 1)
                }
            };
            if (updatedCart[productId].quantity <= 0) {
                delete updatedCart[productId];
            }
            saveCartToLocalStorage(updatedCart);
            return updatedCart;
        });
    };

    const handleLogout = (): void => {
        localStorage.removeItem('username');
        setUsername(null);
    };

    const goToAuthPage = (initialMode: 'login' | 'register'): void => {
        router.push(`/auth?mode=${initialMode}`);
    };

    const goToCart = (): void => {
        router.push('/cart');
    };

    const getTotalItemsInCart = (): number => {
        return Object.values(cart).reduce((total, product) => total + product.quantity, 0);
    };

    const handleSearch = (): void => {
        if (searchQuery.trim()) {
            router.push(`/search?query=${encodeURIComponent(searchQuery)}`);
        }
    };

    const handleSearchKeyPress = (e: React.KeyboardEvent<HTMLInputElement>): void => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    };

    return (
        <div style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <nav style={{ width: '20%' }}>
                    <ul style={{ listStyleType: 'none', padding: 0 }}>
                        {categories.map(category => (
                            <li 
                                key={category.id} 
                                onClick={() => setSelectedCategory(category)}
                                style={{ cursor: 'pointer', marginBottom: '10px', fontWeight: selectedCategory?.id === category.id ? 'bold' : 'normal' }}
                            >
                                {category.name}
                            </li>
                        ))}
                    </ul>
                </nav>

                <div style={{ flexGrow: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                    <input 
                        type="text"
                        placeholder="Pesquisar..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyPress={handleSearchKeyPress}
                        style={{ padding: '5px', width: '200px', marginRight: '10px' }}
                    />
                    <button onClick={handleSearch} style={{ cursor: 'pointer' }}>
                        <img src="/search-icon.png" alt="Buscar" style={{ width: '20px', height: '20px' }} />
                    </button>
                </div>

                <div style={{ width: '20%', textAlign: 'right' }}>
                    {username ? (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                            <span>{username}</span>
                            <button onClick={handleLogout} style={{ marginLeft: '10px' }}>Logout</button>
                            <button onClick={goToCart} style={{ marginLeft: '10px' }}>
                                Ver Carrinho ({getTotalItemsInCart()})
                            </button>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                            <button onClick={() => goToAuthPage('login')}>Login</button>
                            <button onClick={() => goToAuthPage('register')} style={{ marginLeft: '10px' }}>Register</button>
                            <button onClick={goToCart} style={{ marginLeft: '10px' }}>
                                Ver Carrinho ({getTotalItemsInCart()})
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Linha de Produtos Recentes */}
            <div>
                <h2>Lançamentos Recentes</h2>
                <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                    {recentProducts.map(product => (
                        <div key={product.id} style={{ margin: '10px', textAlign: 'center', border: '1px solid #ccc', padding: '10px', width: '200px' }}>
                            <img src={product.image} alt={product.name} style={{ width: '150px', height: '150px', objectFit: 'cover' }} />
                            <p>{product.name}</p>
                            <p>${product[userType === 'juridica' ? 'priceJuridica' : 'priceFisica'].toFixed(2)}</p>
                            {cart[product.id] ? (
                                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                                    <button onClick={() => decrementQuantity(product.id)}>-</button>
                                    <span style={{ margin: '0 10px' }}>{cart[product.id].quantity}</span>
                                    <button onClick={() => incrementQuantity(product.id)}>+</button>
                                </div>
                            ) : (
                                <button onClick={() => addToCart(product)}>Adicionar ao Carrinho</button>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Linha de Produtos por Categoria */}
            <div>
                {groupedProducts.map(subcategory => (
                    <div key={subcategory.id}>
                        <h2>{subcategory.name}</h2>
                        <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                            {subcategory.products.map(product => (
                                <div key={product.id} style={{ margin: '10px', textAlign: 'center', border: '1px solid #ccc', padding: '10px', width: '200px' }}>
                                    <img src={product.image} alt={product.name} style={{ width: '150px', height: '150px', objectFit: 'cover' }} />
                                    <p>{product.name}</p>
                                    <p>${product[userType === 'juridica' ? 'priceJuridica' : 'priceFisica'].toFixed(2)}</p>
                                    {cart[product.id] ? (
                                        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                                            <button onClick={() => decrementQuantity(product.id)}>-</button>
                                            <span style={{ margin: '0 10px' }}>{cart[product.id].quantity}</span>
                                            <button onClick={() => incrementQuantity(product.id)}>+</button>
                                        </div>
                                    ) : (
                                        <button onClick={() => addToCart(product)}>Adicionar ao Carrinho</button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export async function getStaticProps(): Promise<{
    props: {
        categoriesData: Category[];
        recentProductsData: Product[];
        userType: 'fisica' | 'juridica';
    };
    revalidate: number;
}> {
    let categoriesData: Category[] = [];
    let recentProductsData: Product[] = [];

    try {
        const [categoriesResponse, recentProductsResponse] = await Promise.all([
            axios.get<Category[]>('http://localhost:8080/api/categories/'),
            axios.get<Product[]>('http://localhost:8080/api/products/recents/')
        ]);

        categoriesData = categoriesResponse.data;
        recentProductsData = recentProductsResponse.data;
    } catch (error) {
        console.error(error);
    }

    const userType: 'fisica' | 'juridica' = 'fisica';

    return {
        props: {
            categoriesData,
            recentProductsData,
            userType
        },
        revalidate: 10,
    };
}

export default HomePage;
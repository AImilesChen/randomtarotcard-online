import product from '../../content/reports/product.json';
export const reportPrice = '$' + (product.amount / 100).toFixed(2);

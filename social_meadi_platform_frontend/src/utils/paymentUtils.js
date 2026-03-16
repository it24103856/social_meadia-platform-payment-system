// Dummy Payment Utils

export const formatCurrency = (val) => `$${val}`;
export const getStatusColor = (status) => status === 'Paid' ? 'success' : 'warning';
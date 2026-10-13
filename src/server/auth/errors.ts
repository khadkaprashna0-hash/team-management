export const getErrorStatusCode = (message: string): number => {
	if (message.toLowerCase().includes("forbidden")) return 403;
	if (message.toLowerCase().includes("unauthorized")) return 401;
	if (message.toLowerCase().includes("not found")) return 404;
	return 400;
};

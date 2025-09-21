export function capitalizeFirstLetter(str: string) {
	return str.charAt(0).toUpperCase() + str.slice(1);
}

export function lowerCaseFirstLetter(str: string) {
	return str.charAt(0).toLowerCase() + str.slice(1);
}

export function trimToLength(str: string, length: number, indicator?: string) {
	indicator = indicator ?? '';
	return str.length > length ? str.substring(0, length - indicator.length) + indicator : str;
}

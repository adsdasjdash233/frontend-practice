export const ACTIVE_RENTAL_STATUSES = [
  "REQUESTED",
  "APPROVED",
  "RENTED",
  "RETURN_REQUESTED",
];

export const getItemTotalQty = (item) => {
  const parsed = Number(item?.totalQty);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
};

export const getItemRentedQty = (itemId, rentals = []) =>
  rentals.reduce((sum, rental) => {
    if (
      rental?.itemId === itemId &&
      ACTIVE_RENTAL_STATUSES.includes(rental.status)
    ) {
      const qty = Number(rental.qty);
      return sum + (Number.isFinite(qty) && qty >= 1 ? Math.floor(qty) : 1);
    }
    return sum;
  }, 0);

export const getItemAvailableQty = (item, rentals = []) => {
  const total = getItemTotalQty(item);
  const rented = getItemRentedQty(item?.id, rentals);
  return Math.max(0, total - rented);
};

export const saveRentals = (rentals) => {
  localStorage.setItem("rentals", JSON.stringify(rentals));
};

export const loadItemsAndRentals = () => {
  const rawItems = JSON.parse(localStorage.getItem("items")) || [];
  const rawRentals = JSON.parse(localStorage.getItem("rentals")) || [];

  let itemsChanged = false;
  let rentalsChanged = false;
  const rentals = Array.isArray(rawRentals) ? [...rawRentals] : [];

  const items = (Array.isArray(rawItems) ? rawItems : []).map((item) => {
    const normalizedQty = getItemTotalQty(item);
    const hasLegacyRental =
      Boolean(item.renter) &&
      Boolean(item.status) &&
      item.status !== "AVAILABLE";

    if (!hasLegacyRental) {
      if (item.totalQty !== normalizedQty) {
        itemsChanged = true;
        return { ...item, totalQty: normalizedQty };
      }
      return item;
    }

    const alreadyMigrated = rentals.some(
      (r) =>
        r.itemId === item.id &&
        r.renter === item.renter &&
        r.status === item.status &&
        (r.startDate || null) === (item.startDate || null) &&
        (r.endDate || null) === (item.endDate || null)
    );

    if (!alreadyMigrated) {
      rentals.push({
        id: `legacy-${item.id}-${Date.now()}`,
        itemId: item.id,
        renter: item.renter,
        qty: 1,
        startDate: item.startDate || null,
        endDate: item.endDate || null,
        status: item.status,
        rentedAt: item.rentedAt || null,
        returnedAt: item.returnedAt || null,
        cancelReason: item.cancelReason || null,
      });
      rentalsChanged = true;
    }

    itemsChanged = true;
    const {
      renter: _renter,
      startDate: _startDate,
      endDate: _endDate,
      rentedAt: _rentedAt,
      returnedAt: _returnedAt,
      cancelReason: _cancelReason,
      ...restItem
    } = item;

    return {
      ...restItem,
      totalQty: normalizedQty,
      status: "AVAILABLE",
    };
  });

  if (itemsChanged) {
    localStorage.setItem("items", JSON.stringify(items));
  }
  if (rentalsChanged || localStorage.getItem("rentals") === null) {
    saveRentals(rentals);
  }

  return { items, rentals };
};

# DRZ Bike Shop Management System - User Guide 🚴

## About This System

This is a **complete Point of Sale (POS) and Inventory Management System** specifically designed for **DRZ Bike Shop**. 

### What is a POS System?
**POS (Point of Sale)** is the right term! It's where you complete sales transactions with customers. In a bike shop, you use it to:
- **Ring up sales** for bikes and parts
- **Track what's sold** and automatically update inventory
- **Calculate totals** with tax
- **Process multiple items** in one transaction

---

## ✨ Key Features

### 1. **Items Management** (Inventory)
- ✅ **Add Items**: Add complete bikes or bike parts with photos
- ✅ **Edit Items**: Update prices, quantities, and details
- ✅ **Delete Items**: Remove discontinued items
- ✅ **Visual Indicators**: 
  - ✅ Success messages when items are added/edited/deleted
  - 📸 Product photos for easy identification
  - ⚠️ Low stock warnings (5 or fewer items)
  - 🚫 Out of stock badges

### 2. **Sales Counter** (POS System)
- 🛒 Browse all available products with photos
- ➕ Add items to cart
- 🔢 Adjust quantities
- 💰 Automatic total calculation
- 📊 Real-time stock updates after checkout

### 3. **Overview** (Business Dashboard)
- 💵 **Total Cost**: How much you spent on inventory
- 🔴 **Loss**: Items sold at a loss (shown in red)
- 🟢 **Profit**: Your earnings (shown in green)
- 📦 **Total Items**: Current inventory count
- 📋 **Items Summary**: Quick view of all products with profit/loss
- 📜 **Recent Activity**: Latest transactions

### 4. **History**
- 📝 Complete record of all actions:
  - ➕ ADDED items
  - ✏️ EDITED items
  - 🗑️ DELETED items
  - 💳 SALES transactions
- 🕐 Timestamps for everything
- 💾 Export history to text file

---

## 🎯 How to Use

### Adding a New Item (Bike or Part)

1. Go to **"Items"** page
2. Fill in the form:
   - **Name**: e.g., "Mountain Bike 29er" or "Brake Pads"
   - **Barcode**: Optional (for scanning)
   - **Category**: **REQUIRED** - Choose from:
     - Complete Bikes
     - Frames
     - Wheels
     - Brakes
     - Drivetrain (gears, chains)
     - Handlebars
     - Pedals
     - Seats
     - Tires
     - Accessories
     - Other
   - **Quantity**: How many you have in stock
   - **Cost Price**: How much you paid for it (₱)
   - **Selling Price**: What you sell it for (₱)
   - **Photo**: Click to upload product image
3. Click **"Add Item"**
4. ✅ You'll see a success message!
5. The item appears **immediately** in:
   - 📦 Current Inventory below
   - 🛒 Sales Counter (POS page)
   - 📊 Overview page

### Selling Items (Using POS)

1. Go to **"Sales"** page (formerly called POS)
2. Click on products to add them to the cart
3. Adjust quantities with **+** / **-** buttons
4. Review the total (includes 12% tax)
5. Click **"💳 Checkout"**
6. ✅ Sale complete! Inventory automatically updates

### Editing an Item

1. Go to **"Items"** page
2. Click **"✏️ Edit"** on any item
3. Make your changes
4. Click **"Update Item"**
5. ✅ Success message appears!

### Deleting an Item

1. Go to **"Items"** page
2. Click **"🗑️ Delete"** on any item
3. Confirm the deletion
4. ✅ Item removed with confirmation message!

---

## 💡 Pro Tips

### For Better Organization:
- **Always select a category** - it's required for good inventory tracking
- **Add photos** - makes it super easy to identify parts quickly
- **Use barcodes** - if you have a barcode scanner, add them for faster checkout

### For Better Profits:
- Check the **Overview page daily** to track:
  - 🟢 Which items make the most profit
  - 🔴 Which items are selling at a loss
  - 💵 Total inventory value

### For Better Stock Management:
- ⚠️ **Low Stock** badges warn you when stock is ≤5
- 🚫 **Out of Stock** items can't be sold (need to restock)
- Use **History** to see what sells fast

---

## 🏪 Why This Works for a Bike Shop

1. **Visual Product ID**: Photos help you and customers see the exact part/bike
2. **Category System**: Organized by bike parts (brakes, tires, frames, etc.)
3. **Dual Pricing**: Track both your cost and selling price for profit margins
4. **Philippine Peso**: All prices shown in ₱ (your local currency)
5. **Stock Tracking**: Never oversell - system prevents selling out-of-stock items
6. **Complete History**: Track every sale and inventory change

---

## 🔧 Technical Details

- **No Internet Needed**: Works offline, data saved locally on your computer
- **Auto-Save**: Everything saves automatically
- **Browser-Based**: Just open `index.html` in any web browser
- **Mobile-Friendly**: Works on tablets and phones too

---

## 🆘 Troubleshooting

**Q: I added an item but don't see it!**
- ✅ **Fixed!** Items now appear immediately after adding

**Q: No indicator after adding/editing/deleting?**
- ✅ **Fixed!** Green success messages and red error messages now show

**Q: Item not showing in Sales Counter (POS)?**
- ✅ **Fixed!** All items now sync immediately to POS page

**Q: Can I use this for other types of shops?**
- Yes! Just change the categories to match your products

**Q: Is POS the right term?**
- Absolutely! "Point of Sale" is the standard term for retail sales systems. Some people also call it "Sales Counter" or "Cash Register" - we've labeled it as "Sales" in the menu for clarity.

---

## 📞 System Summary

**System Name**: DRZ Bike Shop Management System  
**Purpose**: Complete inventory and sales tracking for bike shop  
**Location**: `C:\Users\zeuel\OneDrive\Desktop\Practice`  
**Files**: 
- `index.html` - Open this to start the system
- `styles.css` - Design and layout
- `script.js` - All the functionality
- `README.md` - Original documentation
- `USER_GUIDE.md` - This guide

---

## 🎉 You're All Set!

Open `index.html` in your browser and start managing your bike shop! The system is ready to use for real sales. 🚴💨

**Refresh your browser** if you had it open to see all the latest improvements!

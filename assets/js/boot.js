// Wake the robin on the pages that have one.
if (document.querySelector('.hero')) mountHome(root); else if (document.querySelector('.words')) mountLists(root);

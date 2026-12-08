import base64
import re
from pathlib import Path

path = Path("SMART_FARM_PRO_COMPLETE.html")
html = path.read_text(encoding="utf-8")

def patch_payload(name, replacements):
    global html
    pattern = re.compile(r"(" + re.escape(name) + r":')([A-Za-z0-9+/=]+)(')")
    match = pattern.search(html)
    if not match:
        raise SystemExit(f"Missing {name} payload")
    decoded = base64.b64decode(match.group(2))
    for old, new in replacements:
        old_b, new_b = old.encode("ascii"), new.encode("ascii")
        count = decoded.count(old_b)
        if count != 1:
            raise SystemExit(f"{name}: expected one match, found {count}: {old[:80]}")
        decoded = decoded.replace(old_b, new_b, 1)
    encoded = base64.b64encode(decoded).decode("ascii")
    html = html[:match.start(2)] + encoded + html[match.end(2):]

old_report = "function reportData(){const rows=getRecords();const buys=rows.filter(r=>r.trade==='buy'&&!r.offspring);const active=buys.filter(r=>!r.sold&&!r.dead);const sold=rows.filter(r=>r.trade==='sell');const buyTotal=buys.reduce((a,r)=>a+(Number(r.buy)||0),0);const sellTotal=sold.reduce((a,r)=>a+(Number(r.actualSellPrice||r.sell)||0),0);const expenses=rows.reduce((a,r)=>a+(Array.isArray(r.expenses)?r.expenses.reduce((x,e)=>x+(Number(e.amount)||0),0):0),0);return {rows,buys,active,sold,buyTotal,sellTotal,expenses,profit:sellTotal-buyTotal-expenses}}"
new_report = "function reportData(){const rows=getRecords();const buys=rows.filter(r=>r.trade==='buy'&&!r.offspring);const active=buys.filter(r=>!r.sold&&!r.dead);const sold=rows.filter(r=>r.trade==='sell');const buyTotal=buys.reduce((a,r)=>a+(Number(r.buy)||0),0);const sellTotal=sold.reduce((a,r)=>a+(Number(r.actualSell??r.actualSellPrice??r.sell)||0),0);const expenses=buys.reduce((a,r)=>a+(Array.isArray(r.expenses)?r.expenses.reduce((x,e)=>x+(Number(e.amount)||0),0):0),0);const soldCostTotal=sold.reduce((a,r)=>{const original=buys.find(x=>x.animalCode===r.animalCode);return a+(Number(r.purchaseCost??original?.buy)||0)},0);const soldExpenseTotal=sold.reduce((a,r)=>{const original=buys.find(x=>x.animalCode===r.animalCode);const fallback=Array.isArray(original?.expenses)?original.expenses.reduce((x,e)=>x+(Number(e.amount)||0),0):0;return a+(Number(r.expenseTotal??fallback)||0)},0);return {rows,buys,active,sold,buyTotal,sellTotal,expenses,soldCostTotal,soldExpenseTotal,profit:sellTotal-soldCostTotal-soldExpenseTotal}}"
patch_payload("dash", [
    (old_report, new_report),
    ("r.actualSellPrice||r.buy||''", "r.actualSell??r.actualSellPrice??r.sell??r.buy??''"),
])
patch_payload("child", [
    ("offspring:!!fresh.offspring,sex:fresh.sex||'',actualSell:amount,date",
     "offspring:!!fresh.offspring,sex:fresh.sex||'',purchaseCost:Number(fresh.buy)||0,actualSell:amount,date"),
])
path.write_text(html, encoding="utf-8")
print("Accounting source patch applied and verified.")

"""Record the Smart Food Filter walkthrough with Playwright.

Needs the app from up.sh and the data from seed_off_sample.py and seed_users.py. Run in the
Playwright container (see README.md). Writes desktop.webm and mobile.webm to OUT_DIR.
"""
import hashlib
import json
import os
import shutil
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import Page, Route, sync_playwright
from playwright.sync_api import TimeoutError as PlaywrightTimeout

APP = os.getenv("APP_URL", "http://127.0.0.1:5173")
OUT = Path(os.getenv("OUT_DIR", "/work/video"))
REPO = Path(os.getenv("REPO_DIR", "/repo"))
USERNAME, PASSWORD = "alex", "demo-password"
API = os.getenv("API_URL", "http://127.0.0.1:8000/api/v1")
LIKED_ON_CAMERA = "5060430551690"  # liked and favourited during the recording
SPEED = float(os.getenv("DEMO_SPEED", "1"))  # lower is faster; handy for smoke runs
IMAGE_CACHE = Path(os.getenv("IMAGE_CACHE", "/work/image-cache"))
TEST_IMAGES = REPO / "Backend/API/utils/test_images/Working Images"

# Caption bar and a visible cursor (Playwright's video doesn't draw the real one)
OVERLAY_JS = """
(() => {
  if (window.__demoOverlay) return;
  window.__demoOverlay = true;
  const style = document.createElement('style');
  style.textContent = `
    #demo-caption { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%); z-index: 2147483647;
      background: rgba(20, 40, 22, 0.92); color: #fff; border-radius: 14px; padding: 14px 26px;
      font: 500 20px/1.4 Inter, Roboto, system-ui, sans-serif; box-shadow: 0 8px 30px rgba(0,0,0,.3);
      max-width: 80vw; text-align: center; transition: opacity .35s; pointer-events: none; }
    #demo-caption b { display: block; color: #81c784; font-size: 14px; letter-spacing: .12em;
      text-transform: uppercase; margin-bottom: 2px; }
    #demo-cursor { position: fixed; width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 50%;
      background: rgba(255, 152, 0, .45); border: 2px solid #e65100; z-index: 2147483647; pointer-events: none;
      transition: transform .12s; left: -50px; top: -50px; }
    #demo-cursor.down { transform: scale(.65); }`;
  const ready = () => {
    document.head.appendChild(style);
    const cursor = document.createElement('div');
    cursor.id = 'demo-cursor';
    document.body.appendChild(cursor);
    const last = sessionStorage.getItem('demo-cursor');
    if (last) { const [x, y] = JSON.parse(last); cursor.style.left = x + 'px'; cursor.style.top = y + 'px'; }
    addEventListener('mousemove', (e) => {
      cursor.style.left = e.clientX + 'px'; cursor.style.top = e.clientY + 'px';
      sessionStorage.setItem('demo-cursor', JSON.stringify([e.clientX, e.clientY]));
    }, true);
    addEventListener('mousedown', () => cursor.classList.add('down'), true);
    addEventListener('mouseup', () => cursor.classList.remove('down'), true);
    const saved = sessionStorage.getItem('demo-caption');
    if (saved) window.__setCaption(...JSON.parse(saved));
  };
  window.__setCaption = (title, text) => {
    sessionStorage.setItem('demo-caption', JSON.stringify([title, text]));
    let el = document.getElementById('demo-caption');
    if (!title) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'demo-caption'; document.body.appendChild(el); }
    el.innerHTML = `<b>${title}</b>${text}`;
  };
  if (document.body) ready(); else addEventListener('DOMContentLoaded', ready);
})();
"""


def api(method: str, path: str, token: str | None = None, body: dict | None = None) -> dict:
    request = urllib.request.Request(f"{API}{path}", method=method, data=json.dumps(body).encode() if body else None,
                                     headers={"Content-Type": "application/json",
                                              **({"Authorization": f"Bearer {token}"} if token else {})})
    with urllib.request.urlopen(request) as response:
        return json.load(response)


def reset_demo_state() -> None:
    """Remove the interactions the video creates, since Like and Favourite toggle on each run."""
    login = api("POST", "/auth/login/", body={"username": USERNAME, "password": PASSWORD})
    token, user_id = login["access_token"], login["user"]["id"]
    for item in api("GET", f"/interactions/{user_id}", token)["interactions"]:
        if item["product_id"] == LIKED_ON_CAMERA:
            api("DELETE", f"/interactions/{item['_id']}", token)


def serve_image(route: Route) -> None:
    """Serve Open Food Facts images from a local cache: their server can take ~10 s per image."""
    path = IMAGE_CACHE / hashlib.sha1(route.request.url.encode()).hexdigest()
    if path.exists():
        route.fulfill(body=path.read_bytes(), content_type="image/jpeg")
        return
    try:
        response = route.fetch(timeout=90_000)
        body = response.body()
        if response.ok:
            path.write_bytes(body)
        route.fulfill(response=response, body=body)
    except Exception:
        route.abort()


def new_context(browser, **options):
    IMAGE_CACHE.mkdir(parents=True, exist_ok=True)
    context = browser.new_context(**options)
    context.add_init_script(OVERLAY_JS)
    context.route("https://images.openfoodfacts.org/**", serve_image)
    return context


def settle(page: Page, timeout: float = 25_000) -> None:
    """Wait until the on-screen product images have loaded (or give up after timeout)."""
    try:
        page.wait_for_function("Array.from(document.images).every((img) => img.complete || img.getBoundingClientRect().top > innerHeight)", timeout=timeout)
    except PlaywrightTimeout:
        print("images still loading at", page.url)


def pause(seconds: float) -> None:
    time.sleep(seconds * SPEED)


def caption(page: Page, title: str, text: str = "") -> None:
    page.evaluate("([t, x]) => window.__setCaption(t, x)", [title, text])


def move_to(page: Page, locator) -> None:
    locator.scroll_into_view_if_needed()
    box = locator.bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2, steps=max(1, int(25 * SPEED)))
    pause(0.3)


def click(page: Page, locator) -> None:
    locator = locator.first
    locator.wait_for(state="visible")
    move_to(page, locator)
    locator.click()


def type_into(page: Page, locator, text: str) -> None:
    click(page, locator)
    locator.first.press_sequentially(text, delay=70 * SPEED)


def scroll(page: Page, pixels: int, steps: int = 12) -> None:
    for _ in range(steps):
        page.mouse.wheel(0, pixels / steps)
        pause(0.05)


def nav(page: Page, name: str) -> None:
    click(page, page.get_by_role("banner").get_by_role("link", name=name, exact=True))


def wait_for_cards(page: Page) -> None:
    page.get_by_role("link", name="View details").first.wait_for(timeout=30_000)


def desktop(browser) -> None:
    context = new_context(browser, viewport={"width": 1440, "height": 900}, device_scale_factor=1,
                                  record_video_dir=str(OUT / "raw-desktop"),
                                  record_video_size={"width": 1440, "height": 900})
    page = context.new_page()
    page.set_default_timeout(30_000)
    try:
        desktop_scenes(page)
    except Exception:
        page.screenshot(path=str(OUT / "failure.png"))
        raise
    video = page.video
    context.close()
    shutil.move(video.path(), OUT / "desktop.webm")


def desktop_scenes(page: Page) -> None:

    # 1. Home
    page.goto(APP)
    settle(page)
    caption(page, "Smart Food Filter", "Checks food products against your diet, allergies and dislikes")
    pause(3.5)
    scroll(page, 500)
    pause(2.5)
    scroll(page, -500)

    # 2. Browse
    caption(page, "Browse", "1,100+ real products from Open Food Facts, with Nutri-Score and NOVA group")
    nav(page, "Browse")
    wait_for_cards(page)
    settle(page)
    pause(2.5)
    scroll(page, 700, 16)
    pause(2)
    scroll(page, -700, 8)

    # 3. Log in
    caption(page, "Log in", "Accounts live in PostgreSQL; preferences and interactions in MongoDB")
    click(page, page.get_by_role("banner").get_by_role("link", name="Log in"))
    type_into(page, page.get_by_label("Username"), USERNAME)
    type_into(page, page.get_by_label("Password"), PASSWORD)
    pause(0.6)
    click(page, page.get_by_role("button", name="Log in"))
    page.wait_for_url(lambda url: "/login" not in url)
    pause(2)

    # 4. Preferences
    caption(page, "Dietary preferences", "Alex is vegetarian, allergic to peanuts and dislikes mushrooms")
    page.goto(f"{APP}/profile/preferences")
    page.get_by_text("Dietary restrictions").first.wait_for()
    pause(1.5)
    move_to(page, page.get_by_text("Allergens").first)
    pause(2.5)
    scroll(page, 300)
    pause(2)

    # 5. Search
    caption(page, "Search", "Search by name, barcode, ingredients or allergens")
    nav(page, "Search")
    type_into(page, page.get_by_label("Product name"), "dark chocolate")
    click(page, page.get_by_role("button", name="Search"))
    wait_for_cards(page)
    settle(page)
    pause(2.5)

    # 6. Product page + suitability check with a trace warning
    caption(page, "Product details", "Ingredients, allergens, traces, labels and nutrition per 100 g")
    page.goto(f"{APP}/food/{LIKED_ON_CAMERA}")
    page.get_by_role("button", name="Is this suitable for me?").wait_for()
    settle(page)
    pause(2.5)
    caption(page, "Suitability check", "Suitable, but it may contain traces of peanuts, so you get a warning")
    click(page, page.get_by_role("button", name="Is this suitable for me?"))
    page.get_by_text("Suitable for you").wait_for()
    pause(3.5)
    caption(page, "Interactions", "Like, dislike or favourite products. The recommenders learn from these")
    click(page, page.get_by_role("button", name="Like", exact=True).last)
    pause(1)
    click(page, page.get_by_role("button", name="Favourite", exact=True).last)
    pause(1.5)
    scroll(page, 450)
    pause(2.5)

    # 7. Check a food that breaks a preference
    caption(page, "Check a food", "Pick any search result to check it against your preferences")
    nav(page, "Check a food")
    type_into(page, page.get_by_label("Product name"), "cream of mushroom")
    click(page, page.get_by_role("button", name="Search"))
    wait_for_cards(page)
    pause(1.5)
    click(page, page.get_by_text("Cream of Mushroom", exact=False))
    page.get_by_text("mushrooms", exact=False).first.wait_for()
    caption(page, "Check a food", "Not suitable: it contains mushrooms, which Alex dislikes")
    pause(4)

    # 8. Barcode scanner
    caption(page, "Scan a barcode", "Upload a barcode photo: OpenCV and ZBar read it, then the product is looked up")
    nav(page, "Scan barcode")
    page.get_by_text("Drop a barcode photo here").wait_for()
    pause(1.5)
    move_to(page, page.get_by_text("Drop a barcode photo here"))
    page.locator("input[type=file]").set_input_files(str(TEST_IMAGES / "KitKat.png"))
    pause(2)
    click(page, page.get_by_role("button", name="Scan barcode"))
    page.get_by_role("heading", name="KitKat").wait_for()  # a successful scan opens the product page
    settle(page)
    pause(1)
    scroll(page, 400)
    pause(3)

    # 9. Similar foods (TF-IDF)
    caption(page, "Similar foods", "TF-IDF on names, ingredients and categories finds products like the one you pick")
    nav(page, "Similar foods")
    type_into(page, page.get_by_label("Product name"), "kitkat")
    click(page, page.get_by_role("button", name="Search"))
    wait_for_cards(page)
    pause(1)
    click(page, page.locator(".MuiCardActionArea-root").first)
    pause(1)
    click(page, page.get_by_role("button", name="Find similar foods"))
    wait_for_cards(page)
    settle(page)
    pause(2.5)
    scroll(page, 500)
    pause(2)

    # 10. Recommenders
    tabs = [
        ("For your diet", "Random products that pass every dietary filter"),
        ("Similar to your likes", "Content-based filtering on the products Alex liked, favourited or viewed"),
        ("People like you", "Collaborative filtering: what users with similar tastes liked"),
        ("Popular", "The most liked and favourited products, still filtered for Alex's diet"),
        ("Machine learning", "An SVD matrix-factorisation model predicts Alex's rating for each product"),
    ]
    caption(page, "Recommendations", "Five recommenders, each filtered so nothing breaks your preferences")
    nav(page, "Recommendations")
    wait_for_cards(page)
    settle(page)
    pause(2.5)
    for index, (label, text) in enumerate(tabs):
        caption(page, f"Recommendations · {label}", text)
        if index:
            click(page, page.get_by_role("tab", name=label))
            wait_for_cards(page)
            settle(page)
        pause(1.5)
        scroll(page, 350, 8)
        pause(2)
        scroll(page, -350, 6)

    # 11. Profile and interaction history
    caption(page, "Profile", "Preferences at a glance, plus a history of everything you've interacted with")
    page.goto(f"{APP}/profile")
    settle(page)
    pause(3)
    page.goto(f"{APP}/profile/interactions")
    settle(page)
    pause(2)
    scroll(page, 500)
    pause(2)

    # 12. System page
    caption(page, "System", "Service status, and retraining the SVD model after new interactions")
    page.goto(f"{APP}/config")
    settle(page)
    pause(4)

    caption(page, "")
    pause(0.5)


def mobile(browser) -> None:
    context = new_context(browser, viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True,
                                  has_touch=True, record_video_dir=str(OUT / "raw-mobile"),
                                  record_video_size={"width": 390, "height": 844})
    page = context.new_page()
    page.goto(f"{APP}/browse")
    wait_for_cards(page)
    settle(page)
    pause(2)
    scroll(page, 900, 16)
    pause(1.5)
    page.get_by_role("button", name="Open menu").click()
    pause(3.5)
    video = page.video
    context.close()
    shutil.move(video.path(), OUT / "mobile.webm")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    reset_demo_state()
    only = sys.argv[1:] or ["desktop", "mobile"]
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        if "desktop" in only:
            desktop(browser)
        if "mobile" in only:
            mobile(browser)
        browser.close()
    print("Recorded to", OUT)


if __name__ == "__main__":
    main()

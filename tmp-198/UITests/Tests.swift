import XCTest

final class Tests: XCTestCase {
    var lab = XCUIApplication(bundleIdentifier: "app.alarming.lab")
    var appName = "Lab"
    let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    let settings = XCUIApplication(bundleIdentifier: "com.apple.Preferences")
    var blockers: [XCUIApplication] {
        ["one", "two", "three"].map { XCUIApplication(bundleIdentifier: "test.blocker.\($0)") }
    }
    let out = URL(fileURLWithPath: "/tmp/lab198")

    func note(_ text: String) {
        let line = "\(Date.now.timeIntervalSince1970) \(text)\n"
        print("LAB198-NOTE \(line)", terminator: "")
        let url = out.appending(path: "notes.txt")
        if let file = try? FileHandle(forWritingTo: url) {
            file.seekToEndOfFile()
            file.write(Data(line.utf8))
        } else {
            try? Data(line.utf8).write(to: url)
        }
    }

    func shoot(_ name: String) {
        try? XCUIScreen.main.screenshot().pngRepresentation.write(to: out.appending(path: "\(name).png"))
    }

    func dump(_ app: XCUIApplication, _ name: String) {
        try? app.debugDescription.write(to: out.appending(path: "\(name).txt"), atomically: true, encoding: .utf8)
    }

    @discardableResult
    func start(_ app: XCUIApplication, _ arguments: [String]) -> String {
        app.launchArguments = arguments
        app.launch()
        let done = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'done' OR label BEGINSWITH 'failed'"))
            .firstMatch
        let found = done.waitForExistence(timeout: 20)
        let label = found ? done.label : "timeout"
        note("\(arguments) -> \(label)")
        return label
    }

    override func setUp() { continueAfterFailure = true }

    func test0Permission() { allowAlarms() }

    func allowAlarms() {
        lab.launchArguments = ["-lab", "ask"]
        lab.launch()
        sleep(3)
        shoot("permission-1")
        let allow = springboard.buttons["Allow"]
        if allow.waitForExistence(timeout: 5) { allow.tap() }
        sleep(1)
        start(lab, ["-lab", "ask"])
        for attempt in 1...3 where !isAuthorized {
            attempt == 1 ? switchOnFromApp() : switchOnFromList(attempt)
            settings.terminate()
            start(lab, ["-lab", "ask"])
        }
        note("permission \(isAuthorized)")
        XCTAssert(isAuthorized)
    }

    var isAuthorized: Bool { lab.staticTexts["done authorized"].exists }

    func tapAlarmSwitch(_ name: String) {
        let toggle = settings.switches.matching(NSPredicate(format: "label CONTAINS[c] 'alarm'")).firstMatch
        let found = toggle.waitForExistence(timeout: 20)
        dump(settings, "permission-\(name)")
        note("alarm switch \(name) \(found) \(found ? String(describing: toggle.value) : "")")
        guard found else { return }
        let inner = toggle.switches.firstMatch
        inner.exists ? inner.tap() : toggle.coordinate(withNormalizedOffset: .init(dx: 0.92, dy: 0.5)).tap()
        sleep(2)
        note("alarm switch now \(String(describing: toggle.value))")
        shoot("permission-\(name)")
    }

    func switchOnFromApp() {
        lab.launchArguments = ["-lab", "settings"]
        lab.launch()
        _ = settings.wait(for: .runningForeground, timeout: 40)
        tapAlarmSwitch("app")
    }

    func switchOnFromList(_ attempt: Int) {
        settings.launch()
        for title in ["Apps", appName] {
            let row = settings.descendants(matching: .any).matching(NSPredicate(format: "label == %@", title)).firstMatch
            for _ in 0..<6 where !(row.waitForExistence(timeout: 5) && row.isHittable) { settings.swipeUp() }
            dump(settings, "permission-list-\(attempt)-\(title)")
            guard row.exists else { note("no row \(title)"); return }
            row.tap()
            sleep(2)
        }
        tapAlarmSwitch("list-\(attempt)")
    }

    func home() {
        XCUIDevice.shared.press(.home)
        sleep(1)
    }

    /// There is no public way to lock the screen.
    func lock() {
        for name in ["pressLockButton", "_pressLockButton", "lock"] {
            let selector = NSSelectorFromString(name)
            guard XCUIDevice.shared.responds(to: selector) else { continue }
            XCUIDevice.shared.perform(selector)
            note("locked with \(name)")
            return
        }
        var count: UInt32 = 0
        let methods = class_copyMethodList(XCUIDevice.self, &count)
        let names = (0..<Int(count)).compactMap { index in methods.map { NSStringFromSelector(method_getName($0[index])) } }
        note("CANNOT LOCK \(names)")
    }

    func clean() {
        home()
        for blocker in blockers { start(blocker, ["-blocker", "end"]) }
        start(lab, ["-lab", "clean"])
        home()
        sleep(2)
    }

    func block(_ count: Int) {
        for blocker in blockers.prefix(count) {
            start(blocker, ["-blocker", "start"])
            home()
        }
    }

    func begin(_ name: String) {
        clean()
        note("=== \(name)")
    }

    /// Sets an alarm, and returns when it is due.
    func set(_ name: String, _ mode: String, seconds: Int = 15) -> Date {
        let label = start(lab, ["-lab", mode, "-seconds", "\(seconds)", "-name", name])
        return Date(timeIntervalSince1970: Double(label.split(separator: " ").last ?? "") ?? 0)
    }

    func watch(_ name: String, due: Date, at times: [Double] = [-1, 1.5, 4, 8]) {
        for after in times {
            Thread.sleep(forTimeInterval: max(0, due.addingTimeInterval(after).timeIntervalSinceNow))
            shoot("\(name)@\(after)")
        }
        note("--- \(name)")
    }

    func ring(_ name: String, blockers count: Int, mode: String = "raw", locked: Bool = false, open: Bool = false, at times: [Double] = [-1, 1.5, 4, 8]) {
        begin(name)
        block(count)
        let due = set(name, mode)
        if !open { home() }
        if locked { lock() }
        watch(name, due: due, at: times)
    }

    func testRaw0() { ring("raw-0", blockers: 0) }
    func testRaw1() { ring("raw-1", blockers: 1) }
    func testRaw2() { ring("raw-2", blockers: 2) }
    func testRaw3() { ring("raw-3", blockers: 3) }
    func testLocked0() { ring("locked-0", blockers: 0, locked: true) }
    func testLocked2() { ring("locked-2", blockers: 2, locked: true) }
    func testOpen0() { ring("open-0", blockers: 0, open: true) }
    func testOpen2() { ring("open-2", blockers: 2, open: true) }
    func testTimerLast2() { ring("timer-last-2", blockers: 2, mode: "timer") }

    /// The countdown is there before the others.
    func testTimerFirst2() {
        begin("timer-first-2")
        let due = set("timer-first-2", "timer", seconds: 60)
        home()
        block(2)
        watch("timer-first-2", due: due)
    }

    func testHoldFirst2() {
        begin("hold-first-2")
        start(lab, ["-lab", "hold", "-score", "0"])
        home()
        block(2)
        let due = set("hold-first-2", "raw")
        home()
        watch("hold-first-2", due: due)
    }

    func testHoldLast2() {
        begin("hold-last-2")
        block(2)
        start(lab, ["-lab", "hold", "-score", "0"])
        let due = set("hold-last-2", "raw")
        home()
        watch("hold-last-2", due: due)
    }

    /// Whether the backup, a minute later, gets through.
    func testEngine2() {
        begin("engine-2")
        block(2)
        let due = set("engine-2", "engine")
        home()
        watch("engine-2", due: due, at: [-1, 2, 8, 58, 62, 68])
    }

    func testPost2() { ring("post-2", blockers: 2, mode: "post") }
    func testAll2() { ring("all-2", blockers: 2, mode: "all") }
    func testPre2() { ring("pre-2", blockers: 2, mode: "pre", at: [1.5, 8, 21.5, 28]) }
    func testDefault2() { ring("default-2", blockers: 2, mode: "default") }
    func testAudio2() { ring("audio-2", blockers: 2, mode: "audio") }

    /// The first ring is stuck, and then the phone locks itself. Does that free the alarm, or its backup?
    func testEngineThenLock2() {
        begin("engine-then-lock-2")
        block(2)
        let due = set("engine-then-lock-2", "engine")
        home()
        watch("engine-then-lock-2 stuck", due: due, at: [2, 15])
        lock()
        watch("engine-then-lock-2 locked", due: due, at: [20, 40, 58, 63, 70])
    }

    func testBurst2() { ring("burst-2", blockers: 2, mode: "burst") }

    func useBare() {
        lab = XCUIApplication(bundleIdentifier: "app.alarming.bare")
        appName = "Bare"
        allowAlarms()
    }

    func test0PermissionBare() { useBare() }
    func testBare0() { useBare(); ring("bare-0", blockers: 0) }
    func testBare2() { useBare(); ring("bare-2", blockers: 2) }
    func testBareBurst2() { useBare(); ring("bare-burst-2", blockers: 2, mode: "burst") }

    /// Our own last alarm left its empty Live Activity behind before the others came. Does the next one take its place?
    func testGhost2() {
        begin("ghost-first")
        let first = set("ghost-first", "raw")
        home()
        watch("ghost-first", due: first, at: [4])
        let top = springboard.coordinate(withNormalizedOffset: .init(dx: 0.4, dy: 0.06))
        top.press(forDuration: 0.05, thenDragTo: springboard.coordinate(withNormalizedOffset: .init(dx: 0.4, dy: 0)))
        sleep(4)
        shoot("ghost-left-behind")
        block(2)
        shoot("ghost-and-2")
        let due = set("ghost-2", "raw")
        home()
        watch("ghost-2", due: due)
    }
}

import XCTest

final class Tests: XCTestCase {
    let lab = XCUIApplication(bundleIdentifier: "app.alarming.lab")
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

    func press(_ selector: String) {
        XCUIDevice.shared.perform(NSSelectorFromString(selector))
    }

    override func setUp() { continueAfterFailure = true }

    func test0Permission() {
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
        for title in ["Apps", "Lab"] {
            let row = settings.descendants(matching: .any).matching(NSPredicate(format: "label == %@", title)).firstMatch
            for _ in 0..<6 where !(row.waitForExistence(timeout: 5) && row.isHittable) { settings.swipeUp() }
            dump(settings, "permission-list-\(attempt)-\(title)")
            guard row.exists else { note("no row \(title)"); return }
            row.tap()
            sleep(2)
        }
        tapAlarmSwitch("list-\(attempt)")
    }

    func clean() {
        XCUIDevice.shared.press(.home)
        for blocker in blockers { start(blocker, ["-blocker", "end"]) }
        start(lab, ["-lab", "clean"])
        XCUIDevice.shared.press(.home)
        sleep(3)
    }

    func scenario(
        _ name: String, blockers count: Int, mode: String, seconds: Int = 15, score: String = "0", locked: Bool = false,
        cleans: Bool = true, dismisses: Bool = true
    ) {
        if cleans { clean() }
        note("=== \(name)")
        for blocker in blockers.prefix(count) {
            start(blocker, ["-blocker", "start", "-score", score])
            XCUIDevice.shared.press(.home)
            sleep(1)
        }
        let label = start(lab, ["-lab", mode, "-seconds", "\(seconds)", "-name", name])
        let due = Date(timeIntervalSince1970: Double(label.split(separator: " ").last ?? "") ?? 0)
        XCUIDevice.shared.press(.home)
        sleep(2)
        if locked { press("pressLockButton") }
        shoot("\(name)-a-before")
        for (tag, after) in [("b", 1.5), ("c", 4.0), ("d", 10.0)] {
            Thread.sleep(forTimeInterval: max(0, due.addingTimeInterval(after).timeIntervalSinceNow))
            shoot("\(name)-\(tag)-\(Int(after))s")
        }
        dump(springboard, name)
        let stop = springboard.buttons.matching(NSPredicate(format: "label CONTAINS[c] 'stop' OR label CONTAINS[c] 'close' OR label CONTAINS[c] 'dismiss'"))
        note("RESULT \(name): title=\(springboard.staticTexts.matching(NSPredicate(format: "label IN {'Raw alarm','Lab alarm'}")).count) buttons=\(stop.allElementsBoundByIndex.map(\.label))")
        if dismisses, stop.firstMatch.exists { stop.firstMatch.tap() }
        sleep(3)
        shoot("\(name)-e-after")
        if locked {
            XCUIDevice.shared.press(.home)
            sleep(1)
            springboard.swipeUp()
        }
    }

    func test1Raw() {
        for count in 0...3 { scenario("raw-\(count)", blockers: count, mode: "raw") }
        scenario("raw-2-score100", blockers: 2, mode: "raw", score: "100")
    }

    func test2Timer() {
        scenario("timer-0", blockers: 0, mode: "timer")
        scenario("timer-1", blockers: 1, mode: "timer")
        scenario("timer-2", blockers: 2, mode: "timer")
    }

    func test3Engine() {
        scenario("engine-2", blockers: 2, mode: "engine")
        scenario("enginetest-2", blockers: 2, mode: "enginetest")
    }

    func test4Locked() {
        scenario("raw-0-locked", blockers: 0, mode: "raw", locked: true)
        scenario("raw-2-locked", blockers: 2, mode: "raw", locked: true)
    }

    /// Rings once and is dismissed, with nothing opened in between, then again with two others there.
    func test5AfterRing() {
        scenario("ghost-first", blockers: 0, mode: "raw")
        scenario("ghost-second-2", blockers: 2, mode: "raw", cleans: false)
        scenario("ghost-third-2", blockers: 2, mode: "raw", cleans: false)
        clean()
    }
}

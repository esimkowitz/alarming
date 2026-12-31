"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.bundledSounds = bundledSounds;
exports.existingSounds = existingSounds;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
/** Which file to bundle under which name, for both platforms. */
function bundledSounds({ sounds = [], soundAliases = {} }) {
    return [
        ...sounds.map((source) => ({ source, name: path.basename(source) })),
        ...Object.entries(soundAliases).map(([name, source]) => ({ source, name })),
    ];
}
/** The bundled sounds whose file exists, each with its absolute path. */
function existingSounds(props, projectRoot) {
    return bundledSounds(props)
        .map(({ source, name }) => ({ source: path.resolve(projectRoot, source), name }))
        .filter(({ source }) => fs.existsSync(source));
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic291bmRzLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vcGx1Z2luL3NyYy9zb3VuZHMudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFLQSxzQ0FLQztBQUdELHdDQUlDO0FBakJELHVDQUF5QjtBQUN6QiwyQ0FBNkI7QUFHN0IsaUVBQWlFO0FBQ2pFLFNBQWdCLGFBQWEsQ0FBQyxFQUFFLE1BQU0sR0FBRyxFQUFFLEVBQUUsWUFBWSxHQUFHLEVBQUUsRUFBd0I7SUFDcEYsT0FBTztRQUNMLEdBQUcsTUFBTSxDQUFDLEdBQUcsQ0FBQyxDQUFDLE1BQU0sRUFBRSxFQUFFLENBQUMsQ0FBQyxFQUFFLE1BQU0sRUFBRSxJQUFJLEVBQUUsSUFBSSxDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsRUFBRSxDQUFDLENBQUM7UUFDcEUsR0FBRyxNQUFNLENBQUMsT0FBTyxDQUFDLFlBQVksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsSUFBSSxFQUFFLE1BQU0sQ0FBQyxFQUFFLEVBQUUsQ0FBQyxDQUFDLEVBQUUsTUFBTSxFQUFFLElBQUksRUFBRSxDQUFDLENBQUM7S0FDNUUsQ0FBQztBQUNKLENBQUM7QUFFRCx5RUFBeUU7QUFDekUsU0FBZ0IsY0FBYyxDQUFDLEtBQTJCLEVBQUUsV0FBbUI7SUFDN0UsT0FBTyxhQUFhLENBQUMsS0FBSyxDQUFDO1NBQ3hCLEdBQUcsQ0FBQyxDQUFDLEVBQUUsTUFBTSxFQUFFLElBQUksRUFBRSxFQUFFLEVBQUUsQ0FBQyxDQUFDLEVBQUUsTUFBTSxFQUFFLElBQUksQ0FBQyxPQUFPLENBQUMsV0FBVyxFQUFFLE1BQU0sQ0FBQyxFQUFFLElBQUksRUFBRSxDQUFDLENBQUM7U0FDaEYsTUFBTSxDQUFDLENBQUMsRUFBRSxNQUFNLEVBQUUsRUFBRSxFQUFFLENBQUMsRUFBRSxDQUFDLFVBQVUsQ0FBQyxNQUFNLENBQUMsQ0FBQyxDQUFDO0FBQ25ELENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgKiBhcyBmcyBmcm9tICdmcyc7XG5pbXBvcnQgKiBhcyBwYXRoIGZyb20gJ3BhdGgnO1xuaW1wb3J0IHR5cGUgeyBFeHBvQWxhcm1QbHVnaW5Qcm9wcyB9IGZyb20gJy4vd2l0aEV4cG9BbGFybSc7XG5cbi8qKiBXaGljaCBmaWxlIHRvIGJ1bmRsZSB1bmRlciB3aGljaCBuYW1lLCBmb3IgYm90aCBwbGF0Zm9ybXMuICovXG5leHBvcnQgZnVuY3Rpb24gYnVuZGxlZFNvdW5kcyh7IHNvdW5kcyA9IFtdLCBzb3VuZEFsaWFzZXMgPSB7fSB9OiBFeHBvQWxhcm1QbHVnaW5Qcm9wcykge1xuICByZXR1cm4gW1xuICAgIC4uLnNvdW5kcy5tYXAoKHNvdXJjZSkgPT4gKHsgc291cmNlLCBuYW1lOiBwYXRoLmJhc2VuYW1lKHNvdXJjZSkgfSkpLFxuICAgIC4uLk9iamVjdC5lbnRyaWVzKHNvdW5kQWxpYXNlcykubWFwKChbbmFtZSwgc291cmNlXSkgPT4gKHsgc291cmNlLCBuYW1lIH0pKSxcbiAgXTtcbn1cblxuLyoqIFRoZSBidW5kbGVkIHNvdW5kcyB3aG9zZSBmaWxlIGV4aXN0cywgZWFjaCB3aXRoIGl0cyBhYnNvbHV0ZSBwYXRoLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGV4aXN0aW5nU291bmRzKHByb3BzOiBFeHBvQWxhcm1QbHVnaW5Qcm9wcywgcHJvamVjdFJvb3Q6IHN0cmluZykge1xuICByZXR1cm4gYnVuZGxlZFNvdW5kcyhwcm9wcylcbiAgICAubWFwKCh7IHNvdXJjZSwgbmFtZSB9KSA9PiAoeyBzb3VyY2U6IHBhdGgucmVzb2x2ZShwcm9qZWN0Um9vdCwgc291cmNlKSwgbmFtZSB9KSlcbiAgICAuZmlsdGVyKCh7IHNvdXJjZSB9KSA9PiBmcy5leGlzdHNTeW5jKHNvdXJjZSkpO1xufVxuIl19
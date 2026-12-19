package com.hanbit.content;

import java.util.Map;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import tools.jackson.databind.JsonNode;

/**
 * Read-only course content.
 *
 * <ul>
 *   <li>{@code GET /api/content}: every collection in one response. The client loads this once at startup.</li>
 *   <li>{@code GET /api/content/{name}}: a single collection, e.g. {@code /api/content/grammar}.</li>
 * </ul>
 * Responses carry an ETag (the content's fingerprint) with {@code no-cache}: the browser keeps its copy
 * but checks it on every load, and gets an empty 304 Not Modified until the content changes. New words
 * then show up on the next page load instead of after a cache timeout.
 */
@RestController
@RequestMapping("/api/content")
public class ContentController {

	private static final CacheControl CACHE = CacheControl.noCache().cachePublic();

	private final ContentService content;

	public ContentController(ContentService content) {
		this.content = content;
	}

	@GetMapping
	public ResponseEntity<Map<String, JsonNode>> all(WebRequest request) {
		String etag = '"' + content.version() + '"';
		if (request.checkNotModified(etag)) {
			return null; // Spring has already answered 304 Not Modified
		}
		return ResponseEntity.ok().cacheControl(CACHE).eTag(etag).body(content.all());
	}

	@GetMapping("/{name}")
	public ResponseEntity<JsonNode> one(@PathVariable String name, WebRequest request) {
		String etag = '"' + content.version() + '-' + name + '"';
		if (content.collection(name).isPresent() && request.checkNotModified(etag)) {
			return null;
		}
		return content.collection(name)
				.map(node -> ResponseEntity.ok().cacheControl(CACHE).eTag(etag).body(node))
				.orElseGet(() -> ResponseEntity.notFound().build());
	}
}

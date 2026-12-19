package com.hanbit.content;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Loads the course content once at startup and serves it from memory.
 *
 * <p>Content is static: it ships inside the jar as {@code classpath:content/<collection>.json}, produced by
 * {@code tools/export-content.mjs} from the original app's {@code data/*.js}. The service keeps each
 * collection as a Jackson tree rather than mapping it to Java classes, because the server never interprets
 * lessons; it only hands them to the React client, which owns their structure.
 *
 * <p>Loading eagerly in the constructor means a missing or malformed file stops the server at startup,
 * instead of failing on a learner's first request.
 */
@Service
public class ContentService {

	/** The collections the client needs, in the order the response lists them. */
	public static final List<String> COLLECTIONS = List.of("units", "vocab", "hangul", "grammar", "stories", "dialogues");

	private final Map<String, JsonNode> collections;
	private final String version;

	public ContentService(ObjectMapper mapper) {
		Map<String, JsonNode> loaded = new LinkedHashMap<>();
		for (String name : COLLECTIONS) {
			loaded.put(name, read(mapper, "content/" + name + ".json"));
		}
		this.collections = Collections.unmodifiableMap(loaded);
		this.version = fingerprint(loaded.toString());
	}

	/**
	 * A short fingerprint of all the content, used as the HTTP ETag: it changes exactly when a content file
	 * changes, so browsers can keep their copy until then.
	 */
	public String version() {
		return version;
	}

	private static String fingerprint(String text) {
		try {
			byte[] hash = MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(hash, 0, 8);
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException("SHA-256 is always available", e);
		}
	}

	/** Every collection, keyed by name: the payload of {@code GET /api/content}. */
	public Map<String, JsonNode> all() {
		return collections;
	}

	/** One collection by name, or empty when the name is unknown. */
	public Optional<JsonNode> collection(String name) {
		return Optional.ofNullable(collections.get(name));
	}

	/** Number of entries in a collection that is a JSON array (0 for objects or unknown names). */
	public int size(String name) {
		JsonNode node = collections.get(name);
		return node != null && node.isArray() ? node.size() : 0;
	}

	private static JsonNode read(ObjectMapper mapper, String path) {
		ClassPathResource resource = new ClassPathResource(path);
		try (InputStream in = resource.getInputStream()) {
			return mapper.readTree(in);
		} catch (IOException e) {
			throw new UncheckedIOException("Could not load course content " + path
					+ ". Run `node tools/export-content.mjs` to generate it.", e);
		}
	}
}

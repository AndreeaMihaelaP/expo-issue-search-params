import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import axios from 'axios';

export default function App() {
  const [lines, setLines] = useState([]);

  useEffect(() => {
    const params = new URLSearchParams();
    params.append('foo', 'bar');
    params.append('baz', 'qux');

    const withURLSearchParams = axios.getUri({
      url: 'https://example.com/api',
      params,
    });

    const withPlainObject = axios.getUri({
      url: 'https://example.com/api',
      params: { foo: 'bar', baz: 'qux' },
    });

    const out = [
      `Passing URLSearchParams:`,
      `  ${withURLSearchParams}`,
      ``,
      `Passing plain object:`,
      `  ${withPlainObject}`,
    ];
    out.forEach((l) => console.log(l));
    setLines(out);
  }, []);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {lines.map((l, i) => (
        <Text key={i} selectable style={styles.line}>{l}</Text>
      ))}
      <StatusBar style="auto" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    paddingTop: 80,
  },
  line: {
    fontFamily: 'Courier',
    fontSize: 13,
    marginVertical: 2,
  },
});
